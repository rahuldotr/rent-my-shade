import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { testConnection } from './config/database';
import { logger, logEvent } from './utils/logger';
import requestLogger from './middleware/requestLogger';
import {
  errorHandler,
  notFoundHandler,
  unhandledRejectionHandler,
  uncaughtExceptionHandler
} from './middleware/errorHandler';
import kioskRoutes from './routes/kiosk';
import umbrellaRoutes from './routes/umbrella';
import rentalRoutes from './routes/rental';
import paymentRoutes from './routes/payment';

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

process.on('unhandledRejection', unhandledRejectionHandler);
process.on('uncaughtException', uncaughtExceptionHandler);

app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? (process.env.ALLOWED_ORIGINS?.split(',') || [])
    : true,
  credentials: true
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
    errorCode: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);

app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Rent My Shade API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  });
});

app.use('/api/v1', (req: Request, res: Response, next: NextFunction) => {
  (req as any).apiVersion = 'v1';
  next();
});

app.use('/api/v1/kiosks', kioskRoutes);
app.use('/api/v1/umbrellas', umbrellaRoutes);
app.use('/api/v1/rentals', rentalRoutes);
app.use('/api/v1/payments', paymentRoutes);

app.get('/api/v1', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Welcome to Rent My Shade API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      kiosks: '/api/v1/kiosks',
      umbrellas: '/api/v1/umbrellas',
      rentals: '/api/v1/rentals',
      payments: '/api/v1/payments'
    }
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  try {
    await testConnection();
    app.listen(PORT, () => {
      logEvent.serverStarted(PORT);
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
      console.log(`📚 API docs: http://localhost:${PORT}/api/v1`);
    });
  } catch (error) {
    logEvent.serverError(error as Error);
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

const gracefulShutdown = (signal: string) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

if (require.main === module) {
  startServer();
}

export default app; 