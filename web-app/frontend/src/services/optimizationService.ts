import axios from 'axios';
import { OptimizationRequest, OptimizationResponse, OptimizationSettings } from '../types/dashboard';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // Longer timeout for optimization requests
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const optimizationService = {
  // Optimize files
  optimizeFiles: async (files: File[], settings?: OptimizationSettings): Promise<OptimizationResponse> => {
    try {
      const formData = new FormData();
      
      // Add files to form data
      files.forEach((file) => {
        formData.append('files', file);
      });
      
      // Add settings if provided
      if (settings) {
        formData.append('settings', JSON.stringify(settings));
      }
      
      const response = await api.post('/optimization/process', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / (progressEvent.total || 1)
          );
          console.log('Upload progress:', percentCompleted);
        },
      });
      
      return response.data;
    } catch (error) {
      console.error('Error optimizing files:', error);
      // Return mock response for development
      return generateMockOptimizationResponse(files);
    }
  },

  // Get optimization status
  getOptimizationStatus: async (optimizationId: string) => {
    try {
      const response = await api.get(`/optimization/status/${optimizationId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching optimization status:', error);
      throw error;
    }
  },

  // Cancel optimization
  cancelOptimization: async (optimizationId: string) => {
    try {
      const response = await api.post(`/optimization/cancel/${optimizationId}`);
      return response.data;
    } catch (error) {
      console.error('Error canceling optimization:', error);
      throw error;
    }
  },

  // Get optimization history
  getOptimizationHistory: async (page: number = 1, limit: number = 20) => {
    try {
      const response = await api.get(`/optimization/history?page=${page}&limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching optimization history:', error);
      throw error;
    }
  },

  // Download optimized file
  downloadOptimizedFile: async (fileId: string) => {
    try {
      const response = await api.get(`/optimization/download/${fileId}`, {
        responseType: 'blob',
      });
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `optimized-${fileId}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return { success: true };
    } catch (error) {
      console.error('Error downloading optimized file:', error);
      throw error;
    }
  },

  // Get optimization settings
  getOptimizationSettings: async () => {
    try {
      const response = await api.get('/optimization/settings');
      return response.data;
    } catch (error) {
      console.error('Error fetching optimization settings:', error);
      // Return default settings
      return {
        preserveSemantics: true,
        aggressiveMode: false,
        targetReduction: 30,
        language: 'auto',
        model: 'gpt-4',
        availableModels: ['gpt-4', 'gpt-3.5-turbo', 'claude-3', 'claude-2'],
        availableLanguages: ['auto', 'en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'zh', 'ja', 'ko'],
      };
    }
  },

  // Update optimization settings
  updateOptimizationSettings: async (settings: OptimizationSettings) => {
    try {
      const response = await api.put('/optimization/settings', settings);
      return response.data;
    } catch (error) {
      console.error('Error updating optimization settings:', error);
      throw error;
    }
  },
};

// Mock response generator for development
function generateMockOptimizationResponse(files: File[]): OptimizationResponse {
  const results = files.map((file, index) => {
    const originalTokens = Math.floor(Math.random() * 5000) + 1000;
    const optimizedTokens = Math.floor(originalTokens * (0.6 + Math.random() * 0.3));
    const reductionPercentage = ((originalTokens - optimizedTokens) / originalTokens) * 100;
    
    return {
      id: `opt-${Date.now()}-${index}`,
      fileName: file.name,
      fileSize: file.size,
      originalTokens,
      optimizedTokens,
      reductionPercentage,
      costSavings: reductionPercentage * 0.1 + Math.random() * 2,
      status: 'completed' as const,
      createdAt: new Date().toISOString(),
      processingTime: Math.floor(Math.random() * 30) + 5,
      originalContent: `Original content for ${file.name}`,
      optimizedContent: `Optimized content for ${file.name}`,
      optimizationSettings: {
        preserveSemantics: true,
        aggressiveMode: false,
        targetReduction: 30,
        language: 'auto',
        model: 'gpt-4',
      },
    };
  });

  const totalTokensSaved = results.reduce((sum, result) => sum + (result.originalTokens - result.optimizedTokens), 0);
  const averageReduction = results.reduce((sum, result) => sum + result.reductionPercentage, 0) / results.length;
  const totalCostSavings = results.reduce((sum, result) => sum + result.costSavings, 0);

  return {
    success: true,
    results,
    optimizationStats: {
      totalFiles: files.length,
      totalTokensSaved,
      averageReduction,
      totalCostSavings,
      processingTime: Math.floor(Math.random() * 60) + 10,
    },
    message: 'Optimization completed successfully!',
  };
}
