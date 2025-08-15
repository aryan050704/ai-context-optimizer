import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, 
  X, 
  FileText, 
  CheckCircle, 
  AlertCircle,
  Trash2,
  Zap
} from 'lucide-react';

interface FileUploadProps {
  files: File[];
  onUpload: (files: File[]) => void;
  onRemove: (index: number) => void;
  onOptimize: () => void;
  isOptimizing: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({
  files,
  onUpload,
  onRemove,
  onOptimize,
  isOptimizing,
}) => {
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});

  const onDrop = useCallback((acceptedFiles: File[]) => {
    // Validate file types
    const validFiles = acceptedFiles.filter(file => {
      const validTypes = [
        'text/plain',
        'text/markdown',
        'application/json',
        'text/javascript',
        'text/typescript',
        'text/css',
        'text/html',
        'application/xml',
        'text/xml',
        'text/csv',
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
      ];
      
      return validTypes.includes(file.type) || file.name.endsWith('.md') || file.name.endsWith('.txt');
    });

    if (validFiles.length !== acceptedFiles.length) {
      alert('Some files were skipped due to unsupported format. Supported: .txt, .md, .json, .js, .ts, .css, .html, .xml, .csv, .pdf, .doc, .docx');
    }

    if (validFiles.length > 0) {
      onUpload(validFiles);
      
      // Simulate upload progress
      validFiles.forEach(file => {
        setUploadProgress(prev => ({ ...prev, [file.name]: 0 }));
        const interval = setInterval(() => {
          setUploadProgress(prev => {
            const newProgress = prev[file.name] + Math.random() * 30;
            if (newProgress >= 100) {
              clearInterval(interval);
              return { ...prev, [file.name]: 100 };
            }
            return { ...prev, [file.name]: newProgress };
          });
        }, 100);
      });
    }
  }, [onUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/*': ['.txt', '.md', '.json', '.js', '.ts', '.css', '.html', '.xml', '.csv'],
      'application/json': ['.json'],
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/msword': ['.doc'],
    },
    multiple: true,
    maxSize: 50 * 1024 * 1024, // 50MB
  });

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'md':
        return '📝';
      case 'json':
        return '📄';
      case 'js':
      case 'ts':
        return '⚡';
      case 'css':
        return '🎨';
      case 'html':
        return '🌐';
      case 'pdf':
        return '📕';
      case 'doc':
      case 'docx':
        return '📘';
      default:
        return '📄';
    }
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200 cursor-pointer ${
          isDragActive
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
        }`}
      >
        <input {...getInputProps()} />
        <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
        {isDragActive ? (
          <p className="text-lg font-medium text-blue-600 dark:text-blue-400">
            Drop files here...
          </p>
        ) : (
          <div>
            <p className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">
              Drag & drop files here
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              or click to select files
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Supports: .txt, .md, .json, .js, .ts, .css, .html, .xml, .csv, .pdf, .doc, .docx (max 50MB)
            </p>
          </div>
        )}
      </div>

      {/* File List */}
      <AnimatePresence>
        {files.map((file, index) => (
          <motion.div
            key={`${file.name}-${index}`}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 flex-1">
                <span className="text-2xl">{getFileIcon(file.name)}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">
                    {file.name}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {formatFileSize(file.size)}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                {/* Upload Progress */}
                {uploadProgress[file.name] !== undefined && uploadProgress[file.name] < 100 && (
                  <div className="flex items-center space-x-2">
                    <div className="w-16 h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all duration-300"
                        style={{ width: `${uploadProgress[file.name]}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500">
                      {Math.round(uploadProgress[file.name])}%
                    </span>
                  </div>
                )}
                
                {/* Success Indicator */}
                {uploadProgress[file.name] === 100 && (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                )}
                
                {/* Remove Button */}
                <button
                  onClick={() => onRemove(index)}
                  className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                  disabled={isOptimizing}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Optimize Button */}
      {files.length > 0 && (
        <motion.button
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          onClick={onOptimize}
          disabled={isOptimizing}
          className={`w-full py-3 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
            isOptimizing
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 text-white hover:scale-105'
          }`}
        >
          {isOptimizing ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Optimizing...</span>
            </>
          ) : (
            <>
              <Zap className="w-5 h-5" />
              <span>Optimize {files.length} file{files.length !== 1 ? 's' : ''}</span>
            </>
          )}
        </motion.button>
      )}

      {/* File Count */}
      {files.length > 0 && (
        <div className="text-center text-sm text-gray-500 dark:text-gray-400">
          {files.length} file{files.length !== 1 ? 's' : ''} ready for optimization
        </div>
      )}
    </div>
  );
};

export default FileUpload;
