@echo off
setlocal enabledelayedexpansion

REM AI Context Optimizer Startup Script for Windows
echo 🚀 Starting AI Context Optimizer...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js v16 or higher.
    pause
    exit /b 1
)

REM Check Node.js version
for /f "tokens=1" %%i in ('node --version') do set NODE_VERSION=%%i
echo ✅ Node.js version: %NODE_VERSION%

REM Check if MongoDB is installed
mongod --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  MongoDB is not installed. Please install MongoDB and start the service.
    echo    You can download MongoDB from: https://www.mongodb.com/try/download/community
)

REM Check if Redis is installed
redis-server --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Redis is not installed. Please install Redis and start the service.
    echo    You can download Redis from: https://redis.io/download
)

REM Navigate to the project directory
cd /d "%~dp0"

REM Check if web-app directory exists
if not exist "web-app" (
    echo ❌ web-app directory not found. Please make sure you're in the correct directory.
    pause
    exit /b 1
)

REM Backend setup
echo 📦 Setting up backend...
cd web-app\backend

REM Check if node_modules exists
if not exist "node_modules" (
    echo 📥 Installing backend dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ Failed to install backend dependencies
        pause
        exit /b 1
    )
)

REM Check if .env file exists
if not exist ".env" (
    echo 📝 Creating .env file...
    (
        echo NODE_ENV=development
        echo PORT=5000
        echo MONGODB_URI=mongodb://localhost:27017/ai-context-optimizer
        echo REDIS_HOST=localhost
        echo REDIS_PORT=6379
        echo JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
        echo CORS_ORIGIN=http://localhost:3000
    ) > .env
    echo ✅ Created .env file. Please review and update the configuration.
)

REM Start backend server
echo 🔧 Starting backend server...
start "Backend Server" cmd /k "npm run dev"

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

REM Frontend setup
echo 📦 Setting up frontend...
cd ..\frontend

REM Check if node_modules exists
if not exist "node_modules" (
    echo 📥 Installing frontend dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ Failed to install frontend dependencies
        pause
        exit /b 1
    )
)

REM Start frontend server
echo 🎨 Starting frontend server...
start "Frontend Server" cmd /k "npm start"

echo.
echo 🎉 AI Context Optimizer is starting up!
echo.
echo 📱 Frontend: http://localhost:3000
echo 🔧 Backend:  http://localhost:5000
echo.
echo The application will open in your browser automatically.
echo Close the command windows to stop the servers.
echo.
pause
