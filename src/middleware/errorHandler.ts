import { Request, Response, NextFunction } from 'express';
import { logger, logEvent } from '../utils/logger';
import ResponseHandler from '../utils/responseHandler';

/**
 * Custom Error Classes
 */
class AppError extends Error {
  statusCode: number;
  errorCode: string | null;
  isOperational: boolean;
  constructor(message: string, statusCode: number, errorCode: string | null = null) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  details: any;
  constructor(message: string, details: any = null) {
    super(message, 400, 'VALIDATION_ERROR');
    this.details = details;
  }
}

class DatabaseError extends AppError {
  originalError: any;
  constructor(message: string, originalError: any = null) {
    super(message, 500, 'DATABASE_ERROR');
    this.originalError = originalError;
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403, 'FORBIDDEN');
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 409, 'CONFLICT');
  }
}

class PaymentError extends AppError {
  paymentDetails: any;
  constructor(message: string, paymentDetails: any = null) {
    super(message, 400, 'PAYMENT_ERROR');
    this.paymentDetails = paymentDetails;
  }
}

class RentalError extends AppError {
  rentalDetails: any;
  constructor(message: string, rentalDetails: any = null) {
    super(message, 400, 'RENTAL_ERROR');
    this.rentalDetails = rentalDetails;
  }
}

/**
 * Error Handler Middleware
 */
const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  let error = { ...err };
  error.message = err.message;
  logEvent.apiError(req, err);
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = new NotFoundError(message);
  }
  if (err.code === 11000) {
    const message = 'Duplicate field value entered';
    error = new ConflictError(message);
  }
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((val: any) => val.message).join(', ');
    error = new ValidationError(message);
  }
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token';
    error = new UnauthorizedError(message);
  }
  if (err.name === 'TokenExpiredError') {
    const message = 'Token expired';
    error = new UnauthorizedError(message);
  }
  if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
    const message = 'Database connection failed';
    error = new DatabaseError(message, err);
  }
  if (err.status === 429) {
    const message = 'Too many requests';
    error = new AppError(message, 429, 'RATE_LIMIT_EXCEEDED');
  }
  if (!error.statusCode) {
    error.statusCode = 500;
    error.message = 'Internal Server Error';
  }
  return ResponseHandler.error(
    res,
    error.statusCode,
    error.message,
    error.errorCode,
    process.env.NODE_ENV === 'development' ? err.stack : null
  );
};

/**
 * Async Error Handler Wrapper
 */
const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Not Found Handler
 */
const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  const error = new NotFoundError(`Route ${req.originalUrl} not found`);
  next(error);
};

/**
 * Unhandled Rejection Handler
 */
const unhandledRejectionHandler = (reason: any, promise: Promise<any>) => {
  logger.error('Unhandled Rejection', {
    reason: reason.toString(),
    stack: reason.stack
  });
  process.exit(1);
};

/**
 * Uncaught Exception Handler
 */
const uncaughtExceptionHandler = (error: Error) => {
  logger.error('Uncaught Exception', {
    error: error.message,
    stack: error.stack
  });
  process.exit(1);
};

export {
  AppError,
  ValidationError,
  DatabaseError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  PaymentError,
  RentalError,
  errorHandler,
  asyncHandler,
  notFoundHandler,
  unhandledRejectionHandler,
  uncaughtExceptionHandler
}; 