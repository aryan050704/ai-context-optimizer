import React from 'react';
import { motion } from 'framer-motion';
import { 
  Zap, 
  Settings, 
  Upload, 
  Download, 
  Play, 
  BarChart3,
  FileText,
  Globe,
  Shield,
  Cpu
} from 'lucide-react';

interface QuickActionsProps {
  onOptimize: () => void;
  isOptimizing: boolean;
  hasFiles: boolean;
}

const QuickActions: React.FC<QuickActionsProps> = ({
  onOptimize,
  isOptimizing,
  hasFiles,
}) => {
  const actions = [
    {
      id: 'optimize',
      title: 'Quick Optimize',
      description: 'Optimize uploaded files',
      icon: <Zap className="w-6 h-6" />,
      color: 'bg-blue-600 hover:bg-blue-700',
      onClick: onOptimize,
      disabled: !hasFiles || isOptimizing,
      loading: isOptimizing,
    },
    {
      id: 'batch',
      title: 'Batch Process',
      description: 'Process multiple files',
      icon: <FileText className="w-6 h-6" />,
      color: 'bg-green-600 hover:bg-green-700',
      onClick: () => console.log('Batch process'),
      disabled: false,
    },
    {
      id: 'settings',
      title: 'Optimization Settings',
      description: 'Configure parameters',
      icon: <Settings className="w-6 h-6" />,
      color: 'bg-purple-600 hover:bg-purple-700',
      onClick: () => console.log('Settings'),
      disabled: false,
    },
    {
      id: 'analytics',
      title: 'Advanced Analytics',
      description: 'Detailed insights',
      icon: <BarChart3 className="w-6 h-6" />,
      color: 'bg-orange-600 hover:bg-orange-700',
      onClick: () => console.log('Analytics'),
      disabled: false,
    },
    {
      id: 'export',
      title: 'Export Results',
      description: 'Download optimized files',
      icon: <Download className="w-6 h-6" />,
      color: 'bg-indigo-600 hover:bg-indigo-700',
      onClick: () => console.log('Export'),
      disabled: false,
    },
    {
      id: 'ai-proxy',
      title: 'AI Proxy Setup',
      description: 'Universal AI platform',
      icon: <Globe className="w-6 h-6" />,
      color: 'bg-teal-600 hover:bg-teal-700',
      onClick: () => console.log('AI Proxy'),
      disabled: false,
    },
  ];

  return (
    <div className="space-y-4">
      {actions.map((action, index) => (
        <motion.button
          key={action.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          onClick={action.onClick}
          disabled={action.disabled}
          className={`w-full p-4 rounded-lg text-white font-medium transition-all duration-200 flex items-center space-x-3 ${
            action.disabled
              ? 'bg-gray-400 cursor-not-allowed'
              : action.color
          } ${!action.disabled ? 'hover:scale-105 active:scale-95' : ''}`}
        >
          <div className="flex-shrink-0">
            {action.loading ? (
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              action.icon
            )}
          </div>
          <div className="text-left">
            <div className="font-semibold">{action.title}</div>
            <div className="text-sm opacity-90">{action.description}</div>
          </div>
        </motion.button>
      ))}

      {/* System Status Indicators */}
      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          System Status
        </h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Optimization Engine</span>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-green-600">Active</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">AI Models</span>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-green-600">Ready</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Security</span>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-green-600">Protected</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickActions;
