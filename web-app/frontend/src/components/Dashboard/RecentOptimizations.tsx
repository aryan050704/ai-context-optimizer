import React from 'react';
import { motion } from 'framer-motion';
import { FileText, Clock, TrendingDown, DollarSign, CheckCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface OptimizationResult {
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
}

interface RecentOptimizationsProps {
  optimizations: OptimizationResult[];
}

const RecentOptimizations: React.FC<RecentOptimizationsProps> = ({ optimizations }) => {
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100';
      case 'processing':
        return 'text-yellow-600 bg-yellow-100';
      case 'failed':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4" />;
      case 'processing':
        return <div className="w-4 h-4 border-2 border-yellow-600 border-t-transparent rounded-full animate-spin" />;
      case 'failed':
        return <div className="w-4 h-4 bg-red-600 rounded-full" />;
      default:
        return <div className="w-4 h-4 bg-gray-600 rounded-full" />;
    }
  };

  if (!optimizations || optimizations.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-4xl mb-2">📄</div>
        <p className="text-gray-500">No recent optimizations</p>
        <p className="text-sm text-gray-400">Upload files to start optimizing</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {optimizations.slice(0, 5).map((optimization, index) => (
        <motion.div
          key={optimization.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <h3 className="font-medium text-gray-900 dark:text-white truncate">
                  {optimization.fileName}
                </h3>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1 ${getStatusColor(
                    optimization.status
                  )}`}
                >
                  {getStatusIcon(optimization.status)}
                  <span className="capitalize">{optimization.status}</span>
                </span>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-500 dark:text-gray-400">File Size</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {formatFileSize(optimization.fileSize)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Tokens Saved</p>
                  <p className="font-medium text-green-600 flex items-center">
                    <TrendingDown className="w-4 h-4 mr-1" />
                    {optimization.reductionPercentage.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Cost Savings</p>
                  <p className="font-medium text-purple-600 flex items-center">
                    <DollarSign className="w-4 h-4 mr-1" />
                    ${optimization.costSavings.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Time</p>
                  <p className="font-medium text-gray-900 dark:text-white flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    {optimization.processingTime ? `${optimization.processingTime}s` : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>
                {optimization.originalTokens.toLocaleString()} → {optimization.optimizedTokens.toLocaleString()} tokens
              </span>
              <span>{formatDistanceToNow(new Date(optimization.createdAt), { addSuffix: true })}</span>
            </div>
          </div>
        </motion.div>
      ))}
      
      {optimizations.length > 5 && (
        <div className="text-center pt-4">
          <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
            View all {optimizations.length} optimizations
          </button>
        </div>
      )}
    </div>
  );
};

export default RecentOptimizations;
