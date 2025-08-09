import { body, param, query, validationResult, ValidationChain, ValidationError as ExpressValidationError } from 'express-validator';
import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../middleware/errorHandler';

interface ValidationErrorDetail {
  field: string;
  message: string;
  value: any;
}

class ValidationUtils {
  static handleValidationErrors(req: Request, res: Response, next: NextFunction): void {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errorDetails: ValidationErrorDetail[] = errors.array().map((error: ExpressValidationError) => ({
        field: error.type === 'field' ? error.path : error.type,
        message: error.msg,
        value: (error as any).value
      }));
      
      throw new ValidationError('Validation failed', errorDetails);
    }
    next();
  }

  static userRegistrationRules(): ValidationChain[] {
    return [
      body('email')
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail(),
      body('phone')
        .optional()
        .isMobilePhone('any')
        .withMessage('Please provide a valid phone number'),
      body('first_name')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('First name must be between 2 and 50 characters'),
      body('last_name')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Last name must be between 2 and 50 characters'),
      body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number')
    ];
  }

  static userLoginRules(): ValidationChain[] {
    return [
      body('email')
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail(),
      body('password')
        .notEmpty()
        .withMessage('Password is required')
    ];
  }

  static rentalCreationRules(): ValidationChain[] {
    return [
      body('customer_name')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Customer name must be between 2 and 100 characters'),
      body('kiosk_id')
        .isInt({ min: 1 })
        .withMessage('Valid kiosk ID is required'),
      body('duration_hours')
        .isInt({ min: 1, max: 24 })
        .withMessage('Duration must be between 1 and 24 hours'),
      body('payment_method')
        .isIn(['credit_card', 'debit_card', 'cash', 'mobile_payment', 'upi'])
        .withMessage('Valid payment method is required'),
      body('amount')
        .isFloat({ min: 0.01 })
        .withMessage('Valid amount is required')
    ];
  }

  static rentalReturnRules(): ValidationChain[] {
    return [
      param('id')
        .isInt({ min: 1 })
        .withMessage('Valid rental ID is required'),
      body('return_condition')
        .optional()
        .isIn(['good', 'damaged', 'lost'])
        .withMessage('Return condition must be good, damaged, or lost'),
      body('notes')
        .optional()
        .isLength({ max: 500 })
        .withMessage('Notes must not exceed 500 characters')
    ];
  }

  static paymentValidationRules(): ValidationChain[] {
    return [
      body('rental_id')
        .isInt({ min: 1 })
        .withMessage('Valid rental ID is required'),
      body('payment_method')
        .isIn(['credit_card', 'debit_card', 'cash', 'mobile_payment', 'upi'])
        .withMessage('Valid payment method is required'),
      body('amount')
        .isFloat({ min: 0.01 })
        .withMessage('Valid amount is required'),
      body('currency')
        .optional()
        .isLength({ min: 3, max: 3 })
        .withMessage('Currency must be 3 characters (e.g., USD)')
    ];
  }

  static kioskValidationRules(): ValidationChain[] {
    return [
      body('name')
        .trim()
        .isLength({ min: 2, max: 255 })
        .withMessage('Kiosk name must be between 2 and 255 characters'),
      body('location')
        .trim()
        .isLength({ min: 5, max: 500 })
        .withMessage('Location must be between 5 and 500 characters'),
      body('latitude')
        .optional()
        .isFloat({ min: -90, max: 90 })
        .withMessage('Latitude must be between -90 and 90'),
      body('longitude')
        .optional()
        .isFloat({ min: -180, max: 180 })
        .withMessage('Longitude must be between -180 and 180'),
      body('status')
        .optional()
        .isIn(['active', 'inactive', 'maintenance'])
        .withMessage('Status must be active, inactive, or maintenance')
    ];
  }

  static umbrellaValidationRules(): ValidationChain[] {
    return [
      body('serial_number')
        .trim()
        .isLength({ min: 3, max: 100 })
        .withMessage('Serial number must be between 3 and 100 characters'),
      body('kiosk_id')
        .isInt({ min: 1 })
        .withMessage('Valid kiosk ID is required'),
      body('model')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Model must not exceed 100 characters'),
      body('color')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('Color must not exceed 50 characters'),
      body('status')
        .optional()
        .isIn(['available', 'rented', 'maintenance', 'lost', 'damaged'])
        .withMessage('Valid status is required')
    ];
  }

  static paginationRules(): ValidationChain[] {
    return [
      query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
      query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
      query('sort_by')
        .optional()
        .isString()
        .withMessage('Sort by must be a string'),
      query('sort_order')
        .optional()
        .isIn(['asc', 'desc'])
        .withMessage('Sort order must be asc or desc')
    ];
  }

  static idParamValidation(): ValidationChain[] {
    return [
      param('id')
        .isInt({ min: 1 })
        .withMessage('Valid ID is required')
    ];
  }

  static uuidValidation(): ValidationChain[] {
    return [
      param('id')
        .isUUID()
        .withMessage('Valid UUID is required')
    ];
  }

  static emailValidation(): ValidationChain[] {
    return [
      body('email')
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail()
    ];
  }

  static phoneValidation(): ValidationChain[] {
    return [
      body('phone')
        .isMobilePhone('any')
        .withMessage('Please provide a valid phone number')
    ];
  }

  static nearbyKiosksRules(): ValidationChain[] {
    return [
      query('latitude')
        .exists()
        .withMessage('Latitude is required')
        .isFloat()
        .withMessage('Latitude must be a number'),
      query('longitude')
        .exists()
        .withMessage('Longitude is required')
        .isFloat()
        .withMessage('Longitude must be a number'),
      query('radius')
        .optional()
        .isFloat({ min: 0.1, max: 50 })
        .withMessage('Radius must be between 0.1 and 50 km')
    ];
  }
}

export default ValidationUtils; 