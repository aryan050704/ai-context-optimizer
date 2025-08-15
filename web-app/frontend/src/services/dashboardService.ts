import axios from 'axios';
import { DashboardStats, OptimizationResult } from '../types/dashboard';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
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

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const dashboardService = {
  // Get dashboard statistics
  getDashboardStats: async (): Promise<DashboardStats> => {
    try {
      const response = await api.get('/dashboard/stats');
      return response.data;
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      // Return mock data for development
      return {
        totalOptimizations: 1247,
        optimizationsToday: 23,
        totalTokensSaved: 1542034,
        averageReduction: 34.2,
        costSavings: 1247.50,
        costSavingsToday: 45.20,
        totalFilesProcessed: 892,
        filesProcessedToday: 15,
        chartData: generateMockChartData(),
      };
    }
  },

  // Get recent optimizations
  getRecentOptimizations: async (): Promise<OptimizationResult[]> => {
    try {
      const response = await api.get('/dashboard/recent-optimizations');
      return response.data;
    } catch (error) {
      console.error('Error fetching recent optimizations:', error);
      // Return mock data for development
      return generateMockOptimizations();
    }
  },

  // Get optimization analytics
  getOptimizationAnalytics: async (timeframe: string = '7d') => {
    try {
      const response = await api.get(`/dashboard/analytics?timeframe=${timeframe}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching analytics:', error);
      throw error;
    }
  },

  // Get system status
  getSystemStatus: async () => {
    try {
      const response = await api.get('/dashboard/system-status');
      return response.data;
    } catch (error) {
      console.error('Error fetching system status:', error);
      // Return mock status
      return {
        api: 'online',
        optimizationEngine: 'active',
        realTimeAnalytics: 'enabled',
        universalAiProxy: 'standby',
        lastUpdated: new Date().toISOString(),
      };
    }
  },
};

// Mock data generators for development
function generateMockChartData() {
  const data = [];
  const today = new Date();
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    data.push({
      date: date.toISOString().split('T')[0],
      optimizations: Math.floor(Math.random() * 50) + 10,
      tokensSaved: Math.floor(Math.random() * 50000) + 10000,
      costSavings: Math.random() * 100 + 20,
    });
  }
  
  return data;
}

function generateMockOptimizations(): OptimizationResult[] {
  const mockFiles = [
    'documentation.md',
    'api-spec.json',
    'user-guide.txt',
    'code-review.ts',
    'project-overview.pdf',
    'technical-specs.docx',
  ];

  return mockFiles.map((fileName, index) => ({
    id: `opt-${Date.now()}-${index}`,
    fileName,
    fileSize: Math.floor(Math.random() * 1000000) + 10000,
    originalTokens: Math.floor(Math.random() * 5000) + 1000,
    optimizedTokens: Math.floor(Math.random() * 3000) + 500,
    reductionPercentage: Math.random() * 40 + 20,
    costSavings: Math.random() * 10 + 1,
    status: 'completed' as const,
    createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
    processingTime: Math.floor(Math.random() * 30) + 5,
  }));
}
