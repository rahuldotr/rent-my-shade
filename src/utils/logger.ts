import winston from 'winston';
import path from 'path';
import fs from 'fs';

// Create logs directory if it doesn't exist
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Define console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
    let log = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length > 0) {
      log += ` ${JSON.stringify(meta)}`;
    }
    if (stack) {
      log += `\n${stack}`;
    }
    return log;
  })
);

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: { service: 'rent-my-shade-api' },
  transports: [
    // Write all logs with level 'error' and below to error.log
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    // Write all logs with level 'info' and below to combined.log
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5
    })
  ]
});

// If we're not in production, log to console as well
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat
  }));
}

type LogEventType = {
  apiRequest: (req: any, res: any, responseTime: number) => void;
  apiError: (req: any, error: Error) => void;
  dbQuery: (query: string, params: any[], executionTime: number) => void;
  dbError: (error: Error, query: string) => void;
  rentalCreated: (rentalId: number, userId: string, umbrellaId: number, duration: number) => void;
  rentalReturned: (rentalId: number, userId: string, umbrellaId: number, actualDuration: number) => void;
  paymentProcessed: (paymentId: string, amount: number, status: string) => void;
  umbrellaAllocated: (umbrellaId: number, kioskId: number) => void;
  umbrellaReturned: (umbrellaId: number, kioskId: number) => void;
  serverStarted: (port: number) => void;
  serverError: (error: Error) => void;
};

// Custom logging methods for different event types
const logEvent: LogEventType = {
  // API Events
  apiRequest: (req, res, responseTime) => {
    logger.info('API Request', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      responseTime: `${responseTime}ms`,
      statusCode: res.statusCode
    });
  },

  apiError: (req, error) => {
    logger.error('API Error', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      error: error.message,
      stack: error.stack
    });
  },

  // Database Events
  dbQuery: (query, params, executionTime) => {
    logger.debug('Database Query', {
      query,
      params,
      executionTime: `${executionTime}ms`
    });
  },

  dbError: (error, query) => {
    logger.error('Database Error', {
      error: error.message,
      query,
      stack: error.stack
    });
  },

  // Business Logic Events
  rentalCreated: (rentalId, userId, umbrellaId, duration) => {
    logger.info('Rental Created', {
      rentalId,
      userId,
      umbrellaId,
      duration
    });
  },

  rentalReturned: (rentalId, userId, umbrellaId, actualDuration) => {
    logger.info('Rental Returned', {
      rentalId,
      userId,
      umbrellaId,
      actualDuration
    });
  },

  paymentProcessed: (paymentId, amount, status) => {
    logger.info('Payment Processed', {
      paymentId,
      amount,
      status
    });
  },

  umbrellaAllocated: (umbrellaId, kioskId) => {
    logger.info('Umbrella Allocated', {
      umbrellaId,
      kioskId
    });
  },

  umbrellaReturned: (umbrellaId, kioskId) => {
    logger.info('Umbrella Returned', {
      umbrellaId,
      kioskId
    });
  },

  // System Events
  serverStarted: (port) => {
    logger.info('Server Started', { port });
  },

  serverError: (error) => {
    logger.error('Server Error', {
      error: error.message,
      stack: error.stack
    });
  }
};

export { logger, logEvent }; 