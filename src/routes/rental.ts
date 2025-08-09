import express, { Request, Response, NextFunction, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import ResponseHandler from '../utils/responseHandler';
import DatabaseUtils from '../utils/database';
import ValidationUtils from '../utils/validation';
import { logEvent } from '../utils/logger';
import moment from 'moment';

const router: Router = express.Router();

/**
 * Create a new rental
 * POST /api/v1/rentals
 */
router.post('/', 
  ValidationUtils.rentalCreationRules(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { customer_name, kiosk_id, duration_hours, payment_method, amount } = req.body;

    // Start transaction
    const result = await DatabaseUtils.executeTransaction(async (trx) => {
      // 1. Check if kiosk exists and has available umbrellas
      const kioskQuery = `
        SELECT id, name, available_umbrellas, total_umbrellas 
        FROM kiosks 
        WHERE id = ? AND status = 'active'
      `;
      const kiosk = await DatabaseUtils.executeQueryInTransaction(trx, kioskQuery, [kiosk_id]);
      
      if (kiosk.length === 0) {
        throw new Error('Kiosk not found or inactive');
      }
      
      if (kiosk[0].available_umbrellas <= 0) {
        throw new Error('No umbrellas available at this kiosk');
      }

      // 2. Find an available umbrella
      const umbrellaQuery = `
        SELECT id, serial_number 
        FROM umbrellas 
        WHERE kiosk_id = ? AND status = 'available' 
        LIMIT 1
      `;
      const umbrellas = await DatabaseUtils.executeQueryInTransaction(trx, umbrellaQuery, [kiosk_id]);
      
      if (umbrellas.length === 0) {
        throw new Error('No umbrellas available for rental');
      }
      
      const umbrella = umbrellas[0];

      // 3. Calculate rental details
      const rentalStart = new Date();
      const expectedReturn = moment(rentalStart).add(duration_hours, 'hours').toDate();
      const hourlyRate = 5.00; // $5 per hour
      const totalAmount = hourlyRate * duration_hours;

      // 4. Create rental record
      const rentalData = {
        customer_name,
        umbrella_id: umbrella.id,
        kiosk_id,
        rental_start: rentalStart,
        expected_return: expectedReturn,
        status: 'active',
        total_amount: totalAmount,
        hourly_rate: hourlyRate,
        duration_hours,
        payment_method,
        amount_paid: amount
      };

      const rentalQuery = `
        INSERT INTO rentals 
        (customer_name, umbrella_id, kiosk_id, rental_start, expected_return, status, 
         total_amount, hourly_rate, duration_hours, payment_method, amount_paid, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      `;
      
      const rentalParams = [
        rentalData.customer_name,
        rentalData.umbrella_id,
        rentalData.kiosk_id,
        rentalData.rental_start,
        rentalData.expected_return,
        rentalData.status,
        rentalData.total_amount,
        rentalData.hourly_rate,
        rentalData.duration_hours,
        rentalData.payment_method,
        rentalData.amount_paid
      ];

      const rentalResult = await DatabaseUtils.executeQueryInTransaction(trx, rentalQuery, rentalParams);
      const rentalId = (rentalResult as any).insertId || rentalResult[0]?.insertId;

      // 5. Update umbrella status to rented
      const updateUmbrellaQuery = `
        UPDATE umbrellas 
        SET status = 'rented', updated_at = NOW() 
        WHERE id = ?
      `;
      await DatabaseUtils.executeQueryInTransaction(trx, updateUmbrellaQuery, [umbrella.id]);

      // 6. Update kiosk available umbrellas count
      const updateKioskQuery = `
        UPDATE kiosks 
        SET available_umbrellas = available_umbrellas - 1, updated_at = NOW() 
        WHERE id = ?
      `;
      await DatabaseUtils.executeQueryInTransaction(trx, updateKioskQuery, [kiosk_id]);

      // 7. Create payment record
      const paymentQuery = `
        INSERT INTO payments 
        (rental_id, customer_name, payment_method, transaction_id, amount, status, 
         currency, processed_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'completed', 'USD', NOW(), NOW(), NOW())
      `;
      
      const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const paymentParams = [rentalId, customer_name, payment_method, transactionId, amount];
      
      await DatabaseUtils.executeQueryInTransaction(trx, paymentQuery, paymentParams);

      // 8. Log the events
      logEvent.rentalCreated(rentalId, customer_name, umbrella.id, duration_hours);
      logEvent.umbrellaAllocated(umbrella.id, kiosk_id);
      logEvent.paymentProcessed(transactionId, amount, 'completed');

      return {
        rental_id: rentalId,
        umbrella_serial: umbrella.serial_number,
        kiosk_name: kiosk[0].name,
        customer_name,
        rental_start: rentalStart,
        expected_return: expectedReturn,
        duration_hours,
        total_amount: totalAmount,
        payment_method,
        transaction_id: transactionId
      };
    });

    return ResponseHandler.created(res, 'Rental created successfully', result);
  })
);

/**
 * Return an umbrella
 * PUT /api/v1/rentals/:id/return
 */
router.put('/:id/return',
  ValidationUtils.idParamValidation(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { return_condition = 'good', notes } = req.body;

    const result = await DatabaseUtils.executeTransaction(async (trx) => {
      // 1. Get rental details
      const rentalQuery = `
        SELECT r.*, u.serial_number, k.name as kiosk_name
        FROM rentals r
        JOIN umbrellas u ON r.umbrella_id = u.id
        JOIN kiosks k ON r.kiosk_id = k.id
        WHERE r.id = ? AND r.status = 'active'
      `;
      const rentals = await DatabaseUtils.executeQueryInTransaction(trx, rentalQuery, [id]);
      
      if (rentals.length === 0) {
        throw new Error('Rental not found or already returned');
      }
      
      const rental = rentals[0];
      const actualReturn = new Date();
      const actualDuration = moment(actualReturn).diff(moment(rental.rental_start), 'hours', true);

      // 2. Update rental status
      const updateRentalQuery = `
        UPDATE rentals 
        SET status = 'returned', actual_return = ?, return_condition = ?, notes = ?, updated_at = NOW()
        WHERE id = ?
      `;
      await DatabaseUtils.executeQueryInTransaction(trx, updateRentalQuery, [
        actualReturn, return_condition, notes, id
      ]);

      // 3. Update umbrella status back to available
      const updateUmbrellaQuery = `
        UPDATE umbrellas 
        SET status = 'available', rental_count = rental_count + 1, updated_at = NOW()
        WHERE id = ?
      `;
      await DatabaseUtils.executeQueryInTransaction(trx, updateUmbrellaQuery, [rental.umbrella_id]);

      // 4. Update kiosk available umbrellas count
      const updateKioskQuery = `
        UPDATE kiosks 
        SET available_umbrellas = available_umbrellas + 1, updated_at = NOW()
        WHERE id = ?
      `;
      await DatabaseUtils.executeQueryInTransaction(trx, updateKioskQuery, [rental.kiosk_id]);

      // 5. Log the events
      logEvent.rentalReturned(id, rental.customer_name, rental.umbrella_id, actualDuration);
      logEvent.umbrellaReturned(rental.umbrella_id, rental.kiosk_id);

      return {
        rental_id: id,
        umbrella_serial: rental.serial_number,
        kiosk_name: rental.kiosk_name,
        customer_name: rental.customer_name,
        rental_start: rental.rental_start,
        actual_return: actualReturn,
        actual_duration_hours: actualDuration,
        return_condition,
        notes
      };
    });

    return ResponseHandler.success(res, 200, 'Umbrella returned successfully', result);
  })
);

/**
 * Get all rentals
 * GET /api/v1/rentals
 */
router.get('/',
  ValidationUtils.paginationRules(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, status, kiosk_id } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    // Build WHERE clause
    const whereConditions: string[] = [];
    const params: any[] = [];
    
    if (status) {
      whereConditions.push('r.status = ?');
      params.push(status);
    }
    
    if (kiosk_id) {
      whereConditions.push('r.kiosk_id = ?');
      params.push(kiosk_id);
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get rentals with pagination
    const rentalsQuery = `
      SELECT r.*, u.serial_number, k.name as kiosk_name
      FROM rentals r
      JOIN umbrellas u ON r.umbrella_id = u.id
      JOIN kiosks k ON r.kiosk_id = k.id
      ${whereClause}
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const rentals = await DatabaseUtils.executeQuery(
      rentalsQuery, 
      [...params, parseInt(limit), offset]
    );

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM rentals r
      JOIN umbrellas u ON r.umbrella_id = u.id
      JOIN kiosks k ON r.kiosk_id = k.id
      ${whereClause}
    `;
    
    const countResult = await DatabaseUtils.executeQuery(countQuery, params);
    const total = countResult[0].total;

    return ResponseHandler.paginated(res, rentals, page, limit, total, 'Rentals retrieved successfully');
  })
);

/**
 * Get rental by ID
 * GET /api/v1/rentals/:id
 */
router.get('/:id',
  ValidationUtils.idParamValidation(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const query = `
      SELECT r.*, u.serial_number, k.name as kiosk_name
      FROM rentals r
      JOIN umbrellas u ON r.umbrella_id = u.id
      JOIN kiosks k ON r.kiosk_id = k.id
      WHERE r.id = ?
    `;
    
    const rentals = await DatabaseUtils.executeQuery(query, [id]);
    
    if (rentals.length === 0) {
      return ResponseHandler.notFound(res, 'Rental not found');
    }

    return ResponseHandler.success(res, 200, 'Rental retrieved successfully', rentals[0]);
  })
);

/**
 * Get active rentals by customer name
 * GET /api/v1/rentals/customer/:name
 */
router.get('/customer/:name',
  asyncHandler(async (req, res) => {
    const { name } = req.params;

    const query = `
      SELECT r.*, u.serial_number, k.name as kiosk_name
      FROM rentals r
      JOIN umbrellas u ON r.umbrella_id = u.id
      JOIN kiosks k ON r.kiosk_id = k.id
      WHERE r.customer_name = ? AND r.status = 'active'
      ORDER BY r.created_at DESC
    `;
    
    const rentals = await DatabaseUtils.executeQuery(query, [name]);

    return ResponseHandler.success(res, 200, 'Customer rentals retrieved successfully', rentals);
  })
);

/**
 * Get overdue rentals
 * GET /api/v1/rentals/overdue
 */
router.get('/overdue',
  asyncHandler(async (req, res) => {
    const query = `
      SELECT r.*, u.serial_number, k.name as kiosk_name
      FROM rentals r
      JOIN umbrellas u ON r.umbrella_id = u.id
      JOIN kiosks k ON r.kiosk_id = k.id
      WHERE r.status = 'active' AND r.expected_return < NOW()
      ORDER BY r.expected_return ASC
    `;
    
    const rentals = await DatabaseUtils.executeQuery(query);

    return ResponseHandler.success(res, 200, 'Overdue rentals retrieved successfully', rentals);
  })
);

export default router; 