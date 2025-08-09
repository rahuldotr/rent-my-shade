import express, { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import ResponseHandler from '../utils/responseHandler';
import DatabaseUtils from '../utils/database';
import ValidationUtils from '../utils/validation';

const router: Router = express.Router();

/**
 * Get all payments
 * GET /api/v1/payments
 */
router.get('/',
  ValidationUtils.paginationRules(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, status, payment_method } = req.query;
    const offset = (page - 1) * limit;

    // Build WHERE clause
    const whereConditions: string[] = [];
    const params: any[] = [];
    
    if (status) {
      whereConditions.push('p.status = ?');
      params.push(status);
    }
    
    if (payment_method) {
      whereConditions.push('p.payment_method = ?');
      params.push(payment_method);
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get payments with rental information
    const paymentsQuery = `
      SELECT p.*, r.customer_name, r.umbrella_id, k.name as kiosk_name
      FROM payments p
      JOIN rentals r ON p.rental_id = r.id
      JOIN kiosks k ON r.kiosk_id = k.id
      ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const payments = await DatabaseUtils.executeQuery(
      paymentsQuery, 
      [...params, parseInt(limit), offset]
    );

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM payments p
      JOIN rentals r ON p.rental_id = r.id
      JOIN kiosks k ON r.kiosk_id = k.id
      ${whereClause}
    `;
    
    const countResult = await DatabaseUtils.executeQuery(countQuery, params);
    const total = countResult[0].total;

    return ResponseHandler.paginated(res, payments, page, limit, total, 'Payments retrieved successfully');
  })
);

/**
 * Get payment by ID
 * GET /api/v1/payments/:id
 */
router.get('/:id',
  ValidationUtils.idParamValidation(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const query = `
      SELECT p.*, r.customer_name, r.umbrella_id, k.name as kiosk_name
      FROM payments p
      JOIN rentals r ON p.rental_id = r.id
      JOIN kiosks k ON r.kiosk_id = k.id
      WHERE p.id = ?
    `;
    
    const payments = await DatabaseUtils.executeQuery(query, [id]);
    
    if (payments.length === 0) {
      return ResponseHandler.notFound(res, 'Payment not found');
    }

    return ResponseHandler.success(res, 200, 'Payment retrieved successfully', payments[0]);
  })
);

/**
 * Get payment statistics
 * GET /api/v1/payments/stats
 */
router.get('/stats',
  asyncHandler(async (req, res) => {
    const { start_date, end_date, kiosk_id } = req.query;

    let whereConditions: string[] = [];
    let params: any[] = [];
    
    if (start_date) {
      whereConditions.push('p.created_at >= ?');
      params.push(start_date);
    }
    
    if (end_date) {
      whereConditions.push('p.created_at <= ?');
      params.push(end_date);
    }
    
    if (kiosk_id) {
      whereConditions.push('r.kiosk_id = ?');
      params.push(kiosk_id);
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const statsQuery = `
      SELECT 
        COUNT(*) as total_payments,
        SUM(p.amount) as total_amount,
        AVG(p.amount) as avg_amount,
        SUM(CASE WHEN p.status = 'completed' THEN p.amount ELSE 0 END) as completed_amount,
        SUM(CASE WHEN p.status = 'failed' THEN p.amount ELSE 0 END) as failed_amount,
        COUNT(CASE WHEN p.payment_method = 'upi' THEN 1 END) as upi_count,
        COUNT(CASE WHEN p.payment_method = 'credit_card' THEN 1 END) as credit_card_count,
        COUNT(CASE WHEN p.payment_method = 'debit_card' THEN 1 END) as debit_card_count,
        COUNT(CASE WHEN p.payment_method = 'cash' THEN 1 END) as cash_count,
        COUNT(CASE WHEN p.payment_method = 'mobile_payment' THEN 1 END) as mobile_payment_count
      FROM payments p
      JOIN rentals r ON p.rental_id = r.id
      ${whereClause}
    `;
    
    const stats = await DatabaseUtils.executeQuery(statsQuery, params);

    return ResponseHandler.success(res, 200, 'Payment statistics retrieved successfully', stats[0]);
  })
);

/**
 * Get payments by customer name
 * GET /api/v1/payments/customer/:name
 */
router.get('/customer/:name',
  asyncHandler(async (req, res) => {
    const { name } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const paymentsQuery = `
      SELECT p.*, r.customer_name, r.umbrella_id, k.name as kiosk_name
      FROM payments p
      JOIN rentals r ON p.rental_id = r.id
      JOIN kiosks k ON r.kiosk_id = k.id
      WHERE r.customer_name = ?
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const payments = await DatabaseUtils.executeQuery(paymentsQuery, [name, parseInt(limit), offset]);

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM payments p
      JOIN rentals r ON p.rental_id = r.id
      WHERE r.customer_name = ?
    `;
    
    const countResult = await DatabaseUtils.executeQuery(countQuery, [name]);
    const total = countResult[0].total;

    return ResponseHandler.paginated(res, payments, page, limit, total, 'Customer payments retrieved successfully');
  })
);

export default router; 