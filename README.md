# AI Context Optimizer

A comprehensive full-stack application for optimizing AI context and managing token usage efficiently. Built with React, Node.js, MongoDB, and Redis.

## 🚀 Features

### Frontend (React + TypeScript)
- **Modern Dashboard** with real-time statistics and analytics
- **File Upload & Optimization** with drag-and-drop support
- **Interactive Charts** using Recharts for data visualization
- **Real-time Updates** via Socket.IO
- **Responsive Design** with Tailwind CSS
- **Dark/Light Mode** support
- **Toast Notifications** for user feedback

### Backend (Node.js + Express)
- **RESTful API** with comprehensive endpoints
- **Authentication & Authorization** with JWT
- **File Processing** with multer
- **Database Integration** with MongoDB
- **Caching** with Redis
- **Real-time Communication** with Socket.IO
- **Rate Limiting** and security middleware
- **Comprehensive Logging** with Winston

### Core Functionality
- **Context Optimization** - Reduce token usage while preserving semantics
- **Cost Analysis** - Track and analyze optimization costs
- **Performance Metrics** - Monitor processing times and success rates
- **Analytics Dashboard** - Detailed insights and reporting
- **File Management** - Upload, process, and download optimized files
- **User Management** - Registration, authentication, and profile management

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **React Query** for state management
- **React Router** for navigation
- **Recharts** for data visualization
- **React Dropzone** for file uploads
- **React Hot Toast** for notifications
- **Lucide React** for icons

### Backend
- **Node.js** with Express
- **MongoDB** with Mongoose
- **Redis** for caching and sessions
- **Socket.IO** for real-time communication
- **JWT** for authentication
- **Multer** for file uploads
- **Winston** for logging
- **Express Validator** for input validation
- **Bcrypt** for password hashing
- **CORS** and **Helmet** for security

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB
- Redis
- npm or yarn

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-context-optimizer/web-app/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create a `.env` file in the backend directory:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/ai-context-optimizer
   REDIS_HOST=localhost
   REDIS_PORT=6379
   JWT_SECRET=your-super-secret-jwt-key
   CORS_ORIGIN=http://localhost:3000
   ```

4. **Start the backend server**
   ```bash
   npm run dev
   ```

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd ../frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

## 🏗️ Project Structure

```
ai-context-optimizer/
├── web-app/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── config/          # Configuration files
│   │   │   ├── middleware/      # Express middleware
│   │   │   ├── routes/          # API routes
│   │   │   ├── services/        # Business logic
│   │   │   ├── utils/           # Utility functions
│   │   │   └── server.js        # Main server file
│   │   ├── logs/                # Application logs
│   │   ├── uploads/             # File uploads
│   │   └── package.json
│   └── frontend/
│       ├── src/
│       │   ├── components/      # React components
│       │   ├── pages/           # Page components
│       │   ├── services/        # API services
│       │   ├── types/           # TypeScript types
│       │   ├── utils/           # Utility functions
│       │   └── App.tsx          # Main app component
│       └── package.json
└── README.md
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh JWT token
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update user profile

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/recent` - Get recent optimizations
- `GET /api/dashboard/status` - Get system status

### Optimization
- `POST /api/optimization/process` - Process file optimization
- `GET /api/optimization/status/:id` - Get optimization status
- `POST /api/optimization/cancel/:id` - Cancel optimization
- `GET /api/optimization/history` - Get optimization history
- `GET /api/optimization/download/:fileId` - Download optimized file
- `GET /api/optimization/settings` - Get optimization settings
- `PUT /api/optimization/settings` - Update optimization settings

### Analytics
- `GET /api/analytics/optimization` - Get optimization analytics
- `GET /api/analytics/performance` - Get performance metrics
- `GET /api/analytics/cost` - Get cost analysis
- `GET /api/analytics/tokens` - Get token usage statistics
- `POST /api/analytics/report` - Generate custom report
- `GET /api/analytics/export` - Export analytics data

## 🎨 UI Components

### Dashboard Components
- **StatCard** - Display key metrics with trends
- **OptimizationChart** - Interactive charts for analytics
- **RecentOptimizations** - List of recent optimization results
- **QuickActions** - Common action buttons
- **FileUpload** - Drag-and-drop file upload
- **LoadingSpinner** - Loading indicators

### Features
- **Responsive Design** - Works on all device sizes
- **Dark/Light Mode** - Toggle between themes
- **Real-time Updates** - Live data updates via WebSocket
- **Error Handling** - Comprehensive error states
- **Loading States** - Smooth loading experiences
- **Accessibility** - WCAG compliant components

## 🔒 Security Features

- **JWT Authentication** - Secure token-based auth
- **Password Hashing** - Bcrypt for password security
- **Rate Limiting** - Prevent abuse
- **Input Validation** - Sanitize all inputs
- **CORS Protection** - Cross-origin request security
- **Helmet** - Security headers
- **File Upload Validation** - Secure file handling

## 📊 Analytics & Monitoring

- **Performance Tracking** - Monitor optimization performance
- **Cost Analysis** - Track token usage and costs
- **User Analytics** - User behavior insights
- **System Monitoring** - Health checks and status
- **Error Tracking** - Comprehensive error logging
- **Real-time Metrics** - Live dashboard updates

## 🚀 Deployment

### Backend Deployment
1. Set up MongoDB and Redis instances
2. Configure environment variables
3. Build and deploy to your preferred platform
4. Set up SSL certificates
5. Configure domain and DNS

### Frontend Deployment
1. Build the production bundle
2. Deploy to CDN or hosting platform
3. Configure environment variables
4. Set up custom domain

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the API endpoints

## 🔮 Future Enhancements

- **AI Model Integration** - Connect to actual AI APIs
- **Advanced Analytics** - More detailed reporting
- **Team Collaboration** - Multi-user support
- **API Rate Limiting** - Per-user limits
- **File Versioning** - Track file changes
- **Export Formats** - PDF, Excel exports
- **Mobile App** - React Native version
- **Plugin System** - Extensible architecture

---

**Built with ❤️ for efficient AI context optimization**