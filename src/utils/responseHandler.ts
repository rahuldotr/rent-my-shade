import { Response } from 'express';
import { logger } from './logger';

interface ApiResponse {
  success: boolean;
  message: string;
  data?: any;
  timestamp: string;
  errorCode?: string | null;
  details?: any;
  meta?: any;
}

interface PaginationMeta {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

class ResponseHandler {
  static success(
    res: Response,
    statusCode: number = 200,
    message: string = 'Success',
    data: any = null,
    meta: any = {}
  ): Response {
    const response: ApiResponse = {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
      ...meta
    };

    logger.info('API Success Response', {
      statusCode,
      message,
      dataType: data ? typeof data : 'null'
    });

    return res.status(statusCode).json(response);
  }

  static error(
    res: Response,
    statusCode: number = 500,
    message: string = 'Internal Server Error',
    errorCode: string | null = null,
    details: any = null
  ): Response {
    const response: ApiResponse = {
      success: false,
      message,
      errorCode,
      timestamp: new Date().toISOString()
    };

    if (details && process.env.NODE_ENV !== 'production') {
      response.details = details;
    }

    logger.error('API Error Response', {
      statusCode,
      message,
      errorCode,
      details
    });

    return res.status(statusCode).json(response);
  }

  static validationError(res: Response, errors: any[]): Response {
    return this.error(res, 400, 'Validation Error', 'VALIDATION_ERROR', errors);
  }

  static notFound(res: Response, message: string = 'Resource not found'): Response {
    return this.error(res, 404, message, 'NOT_FOUND');
  }

  static unauthorized(res: Response, message: string = 'Unauthorized'): Response {
    return this.error(res, 401, message, 'UNAUTHORIZED');
  }

  static forbidden(res: Response, message: string = 'Forbidden'): Response {
    return this.error(res, 403, message, 'FORBIDDEN');
  }

  static conflict(res: Response, message: string = 'Resource conflict'): Response {
    return this.error(res, 409, message, 'CONFLICT');
  }

  static created(res: Response, message: string = 'Resource created successfully', data: any = null): Response {
    return this.success(res, 201, message, data);
  }

  static noContent(res: Response): Response {
    return res.status(204).send();
  }

  static paginated(
    res: Response,
    data: any[],
    page: number,
    limit: number,
    total: number,
    message: string = 'Data retrieved successfully'
  ): Response {
    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    const meta: PaginationMeta = {
      pagination: {
        page: parseInt(page.toString()),
        limit: parseInt(limit.toString()),
        total,
        totalPages,
        hasNext,
        hasPrev
      }
    };

    return this.success(res, 200, message, data, meta);
  }
}

export default ResponseHandler; 