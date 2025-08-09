import { Request, Response, NextFunction } from 'express';
import { logEvent } from '../utils/logger';

/**
 * Request Logging Middleware
 * Logs all incoming requests with timing information
 */
const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();

  // Log request start
  logEvent.apiRequest(req, res, 0);

  // Override res.end to capture response time
  const originalEnd = res.end;
  res.end = function (this: Response, chunk: any, encoding?: any) {
    const responseTime = Date.now() - start;
    
    // Log request completion with response time
    logEvent.apiRequest(req, res, responseTime);
    
    // Call original end method
    return originalEnd.call(this, chunk, encoding);
  };

  next();
};

export default requestLogger; 