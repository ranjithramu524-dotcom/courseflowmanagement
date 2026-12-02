const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const { connectDB, getDbStatus } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const careerHubRoutes = require('./routes/careerHubRoutes');
const campusSystemsRoutes = require('./routes/campusSystemsRoutes');
const errorHandler = require('./middleware/errorHandler');
const { uploadsDir } = require('./middleware/upload');

const createApp = () => {
  const app = express();

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow non-browser tools (curl/Postman/tests) and configured client origins
        if (!origin || allowedOrigins.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} is not allowed by CORS`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.use('/uploads', express.static(uploadsDir));

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'CourseFlow Student Management API',
      timestamp: new Date().toISOString(),
      database: getDbStatus(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/hub', careerHubRoutes);
  app.use('/api/systems', campusSystemsRoutes);

  app.use('/api', (req, res) => {
    res.status(404).json({
      success: false,
      message: `API route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Serve built React frontend on the same localhost port when available
  const frontendDistDir = path.join(__dirname, '..', 'frontend', 'dist');
  const frontendIndexHtml = path.join(frontendDistDir, 'index.html');
  if (fs.existsSync(frontendIndexHtml)) {
    app.use(express.static(frontendDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
      }
      return res.sendFile(frontendIndexHtml);
    });
  } else {
    app.use((req, res) => {
      res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
      });
    });
  }

  app.use(errorHandler);

  return app;
};

const startServer = async () => {
  await connectDB();
  const app = createApp();
  const PORT = Number(process.env.PORT) || 5000;
  const server = app.listen(PORT, () => {
    console.log(`CourseFlow backend server running on http://localhost:${PORT}`);
  });
  return { app, server };
};

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
