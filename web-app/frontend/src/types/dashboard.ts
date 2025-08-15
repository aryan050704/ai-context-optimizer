export interface DashboardStats {
  totalOptimizations: number;
  optimizationsToday: number;
  totalTokensSaved: number;
  averageReduction: number;
  costSavings: number;
  costSavingsToday: number;
  totalFilesProcessed: number;
  filesProcessedToday: number;
  chartData: ChartDataPoint[];
}

export interface ChartDataPoint {
  date: string;
  optimizations: number;
  tokensSaved: number;
  costSavings: number;
}

export interface OptimizationResult {
  id: string;
  fileName: string;
  fileSize: number;
  originalTokens: number;
  optimizedTokens: number;
  reductionPercentage: number;
  costSavings: number;
  status: 'completed' | 'processing' | 'failed';
  createdAt: string;
  processingTime?: number;
  originalContent?: string;
  optimizedContent?: string;
  optimizationSettings?: OptimizationSettings;
}

export interface OptimizationSettings {
  preserveSemantics: boolean;
  aggressiveMode: boolean;
  targetReduction: number;
  language: string;
  model: string;
}

export interface FileUploadResponse {
  success: boolean;
  fileId: string;
  fileName: string;
  fileSize: number;
  message?: string;
}

export interface OptimizationRequest {
  files: File[];
  settings?: OptimizationSettings;
}

export interface OptimizationResponse {
  success: boolean;
  results: OptimizationResult[];
  optimizationStats: {
    totalFiles: number;
    totalTokensSaved: number;
    averageReduction: number;
    totalCostSavings: number;
    processingTime: number;
  };
  message?: string;
}
