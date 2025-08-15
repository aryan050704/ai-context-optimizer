import React, { useState, useEffect } from 'react';
import { useQuery } from 'react-query';
import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  FileText, 
  Zap, 
  BarChart3,
  Play,
  Settings,
  Upload,
  Download
} from 'lucide-react';
import { toast } from 'react-hot-toast';

// Components
import StatCard from '../../components/Dashboard/StatCard';
import OptimizationChart from '../../components/Dashboard/OptimizationChart';
import RecentOptimizations from '../../components/Dashboard/RecentOptimizations';
import QuickActions from '../../components/Dashboard/QuickActions';
import FileUpload from '../../components/Dashboard/FileUpload';
import LoadingSpinner from '../../components/UI/LoadingSpinner';

// Services
import { dashboardService } from '../../services/dashboardService';
import { optimizationService } from '../../services/optimizationService';

// Types
import { DashboardStats, OptimizationResult } from '../../types/dashboard';

const Dashboard: React.FC = () => {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

  // Fetch dashboard data
  const { data: dashboardData, isLoading, error, refetch } = useQuery<DashboardStats>(
    'dashboard-stats',
    dashboardService.getDashboardStats,
    {
      refetchInterval: 30000, // Refetch every 30 seconds
      staleTime: 10000,
    }
  );

  // Fetch recent optimizations
  const { data: recentOptimizations } = useQuery<OptimizationResult[]>(
    'recent-optimizations',
    dashboardService.getRecentOptimizations,
    {
      staleTime: 60000, // 1 minute
    }
  );

  const handleQuickOptimize = async () => {
    if (uploadedFiles.length === 0) {
      toast.error('Please upload files first');
      return;
    }

    setIsOptimizing(true);
    try {
      const result = await optimizationService.optimizeFiles(uploadedFiles);
      toast.success(`Optimization completed! Saved ${result.optimizationStats.reductionPercentage.toFixed(1)}% tokens`);
      refetch(); // Refresh dashboard data
      setUploadedFiles([]); // Clear uploaded files
    } catch (error) {
      toast.error('Optimization failed. Please try again.');
      console.error('Optimization error:', error);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleFileUpload = (files: File[]) => {
    setUploadedFiles(prev => [...prev, ...files]);
    toast.success(`${files.length} file(s) uploaded successfully`);
  };

  const handleFileRemove = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error Loading Dashboard</h2>
          <p className="text-gray-600 mb-4">Failed to load dashboard data</p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            AI Context Optimizer Pro
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Universal Token Management & Optimization Dashboard
          </p>
        </motion.div>

        {/* Stats Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          <StatCard
            title="Total Optimizations"
            value={dashboardData?.totalOptimizations || 0}
            icon={<BarChart3 className="w-6 h-6" />}
            trend={dashboardData?.optimizationsToday || 0}
            trendLabel="today"
            color="blue"
          />
          <StatCard
            title="Tokens Saved"
            value={dashboardData?.totalTokensSaved?.toLocaleString() || '0'}
            icon={<TrendingDown className="w-6 h-6" />}
            trend={dashboardData?.averageReduction || 0}
            trendLabel="avg reduction %"
            color="green"
          />
          <StatCard
            title="Cost Savings"
            value={`$${dashboardData?.costSavings?.toFixed(2) || '0.00'}`}
            icon={<DollarSign className="w-6 h-6" />}
            trend={dashboardData?.costSavingsToday || 0}
            trendLabel="today"
            color="purple"
          />
          <StatCard
            title="Files Processed"
            value={dashboardData?.totalFilesProcessed || 0}
            icon={<FileText className="w-6 h-6" />}
            trend={dashboardData?.filesProcessedToday || 0}
            trendLabel="today"
            color="orange"
          />
        </motion.div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Charts and Analytics */}
          <div className="lg:col-span-2 space-y-8">
            {/* Optimization Chart */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Optimization Trends
                </h2>
                <div className="flex space-x-2">
                  <button className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg">
                    7 Days
                  </button>
                  <button className="px-3 py-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                    30 Days
                  </button>
                </div>
              </div>
              <OptimizationChart data={dashboardData?.chartData || []} />
            </motion.div>

            {/* Recent Optimizations */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Recent Optimizations
                </h2>
                <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                  View All
                </button>
              </div>
              <RecentOptimizations optimizations={recentOptimizations || []} />
            </motion.div>
          </div>

          {/* Right Column - Quick Actions and File Upload */}
          <div className="space-y-8">
            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Quick Actions
              </h2>
              <QuickActions
                onOptimize={handleQuickOptimize}
                isOptimizing={isOptimizing}
                hasFiles={uploadedFiles.length > 0}
              />
            </motion.div>

            {/* File Upload */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Upload Files
              </h2>
              <FileUpload
                files={uploadedFiles}
                onUpload={handleFileUpload}
                onRemove={handleFileRemove}
                onOptimize={handleQuickOptimize}
                isOptimizing={isOptimizing}
              />
            </motion.div>

            {/* System Status */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                System Status
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-300">API Status</span>
                  <span className="flex items-center text-green-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Online
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-300">Optimization Engine</span>
                  <span className="flex items-center text-green-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Active
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-300">Real-time Analytics</span>
                  <span className="flex items-center text-green-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                    Enabled
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-300">Universal AI Proxy</span>
                  <span className="flex items-center text-yellow-600">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                    Standby
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
