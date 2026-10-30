import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env';
import apiRoutes from './routes';
import { notFoundHandler } from './middlewares/notFound.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { serverAdapter } from './config/bull-board';

const app: Application = express();

// Security and utility middlewares
app.use(helmet());
app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
    exposedHeaders: ['Authorization'],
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

app.use("/admin/queues", serverAdapter.getRouter());

// Main API Routes
app.use('/api', apiRoutes);

// Fallback Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
