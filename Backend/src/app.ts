import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env';
import apiRoutes from './routes';
import { notFoundHandler } from './middlewares/notFound.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { serverAdapter } from './config/bull-board';
import { bullBoardAuth } from './middlewares/bullBoardAuth.middleware';

const app: Application = express();

// Security and utility middlewares
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  config.frontendUrl,
  config.corsOrigin !== '*' ? config.corsOrigin : undefined,
].filter(Boolean) as string[];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      // In development or if wildcard, allow any requesting origin dynamically to support credentials
      if (!config.isProduction || config.corsOrigin === '*' || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Org-Id', 'X-Internal-Api-Key'],
    exposedHeaders: ['Authorization', 'X-Org-Id'],
  })
);
app.use(morgan(config.isProduction ? 'combined' : 'dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root welcome route
app.get('/', (_req, res) => {
  res.json({
    message: 'Welcome to AI HR Recruiter Agent API',
    status: 'online',
    docs: '/api/health',
  });
});

app.use("/admin/queues", bullBoardAuth, serverAdapter.getRouter());

// Main API Routes
app.use('/api', apiRoutes);

// Fallback Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
