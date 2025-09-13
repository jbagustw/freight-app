# .env file for Freight Forwarding System
# Copy this file to .env and update with your actual values

# Frontend Configuration
PORT=3000
SESSION_SECRET=your-secret-key-change-this-in-production

# Backend API Configuration
API_PORT=3001
API_URL=http://localhost:3001/api

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=freight_forwarding

# JWT Configuration (for future implementation)
JWT_SECRET=your-jwt-secret-change-this-in-production
JWT_EXPIRES_IN=24h

# Email Configuration (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Environment
NODE_ENV=development

# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS Settings
CORS_ORIGIN=http://localhost:3000

# File Upload Settings
MAX_FILE_SIZE=10485760
UPLOAD_DIR=uploads/

# Timezone
TZ=Asia/Jakarta