import express, { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import ResponseHandler from '../utils/responseHandler';
import DatabaseUtils from '../utils/database';
import ValidationUtils from '../utils/validation';

const router: Router = express.Router();

/**
 * Get all umbrellas
 * GET /api/v1/umbrellas
 */
router.get('/',
  ValidationUtils.paginationRules(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { page = 1, limit = 20, status, kiosk_id, model } = req.query;
    const offset = (page - 1) * limit;

    // Build WHERE clause
    const whereConditions: string[] = [];
    const params: any[] = [];
    
    if (status) {
      whereConditions.push('u.status = ?');
      params.push(status);
    }
    
    if (kiosk_id) {
      whereConditions.push('u.kiosk_id = ?');
      params.push(kiosk_id);
    }
    
    if (model) {
      whereConditions.push('u.model = ?');
      params.push(model);
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get umbrellas with kiosk information
    const umbrellasQuery = `
      SELECT u.*, k.name as kiosk_name, k.location as kiosk_location
      FROM umbrellas u
      JOIN kiosks k ON u.kiosk_id = k.id
      ${whereClause}
      ORDER BY u.serial_number ASC
      LIMIT ? OFFSET ?
    `;
    
    const umbrellas = await DatabaseUtils.executeQuery(
      umbrellasQuery, 
      [...params, parseInt(limit), offset]
    );

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM umbrellas u
      JOIN kiosks k ON u.kiosk_id = k.id
      ${whereClause}
    `;
    
    const countResult = await DatabaseUtils.executeQuery(countQuery, params);
    const total = countResult[0].total;

    return ResponseHandler.paginated(res, umbrellas, page, limit, total, 'Umbrellas retrieved successfully');
  })
);

/**
 * Get available umbrellas
 * GET /api/v1/umbrellas/available
 */
router.get('/available',
  asyncHandler(async (req, res) => {
    const { kiosk_id } = req.query;

    let whereConditions = ['u.status = ?'];
    let params = ['available'];
    
    if (kiosk_id) {
      whereConditions.push('u.kiosk_id = ?');
      params.push(kiosk_id);
    }
    
    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    const query = `
      SELECT u.*, k.name as kiosk_name, k.location as kiosk_location
      FROM umbrellas u
      JOIN kiosks k ON u.kiosk_id = k.id
      ${whereClause}
      ORDER BY u.serial_number ASC
    `;
    
    const umbrellas = await DatabaseUtils.executeQuery(query, params);

    return ResponseHandler.success(res, 200, 'Available umbrellas retrieved successfully', umbrellas);
  })
);

/**
 * Get umbrella by ID
 * GET /api/v1/umbrellas/:id
 */
router.get('/:id',
  ValidationUtils.idParamValidation(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const query = `
      SELECT u.*, k.name as kiosk_name, k.location as kiosk_location
      FROM umbrellas u
      JOIN kiosks k ON u.kiosk_id = k.id
      WHERE u.id = ?
    `;
    
    const umbrellas = await DatabaseUtils.executeQuery(query, [id]);
    
    if (umbrellas.length === 0) {
      return ResponseHandler.notFound(res, 'Umbrella not found');
    }

    return ResponseHandler.success(res, 200, 'Umbrella retrieved successfully', umbrellas[0]);
  })
);

/**
 * Get umbrella by serial number
 * GET /api/v1/umbrellas/serial/:serial
 */
router.get('/serial/:serial',
  asyncHandler(async (req, res) => {
    const { serial } = req.params;

    const query = `
      SELECT u.*, k.name as kiosk_name, k.location as kiosk_location
      FROM umbrellas u
      JOIN kiosks k ON u.kiosk_id = k.id
      WHERE u.serial_number = ?
    `;
    
    const umbrellas = await DatabaseUtils.executeQuery(query, [serial]);
    
    if (umbrellas.length === 0) {
      return ResponseHandler.notFound(res, 'Umbrella not found');
    }

    return ResponseHandler.success(res, 200, 'Umbrella retrieved successfully', umbrellas[0]);
  })
);

/**
 * Get umbrella rental history
 * GET /api/v1/umbrellas/:id/history
 */
router.get('/:id/history',
  ValidationUtils.idParamValidation(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    // First check if umbrella exists
    const umbrellaQuery = `SELECT id, serial_number FROM umbrellas WHERE id = ?`;
    const umbrellas = await DatabaseUtils.executeQuery(umbrellaQuery, [id]);
    
    if (umbrellas.length === 0) {
      return ResponseHandler.notFound(res, 'Umbrella not found');
    }

    // Get rental history
    const historyQuery = `
      SELECT r.*, k.name as kiosk_name
      FROM rentals r
      JOIN kiosks k ON r.kiosk_id = k.id
      WHERE r.umbrella_id = ?
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const history = await DatabaseUtils.executeQuery(historyQuery, [id, parseInt(limit), offset]);

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM rentals r
      WHERE r.umbrella_id = ?
    `;
    
    const countResult = await DatabaseUtils.executeQuery(countQuery, [id]);
    const total = countResult[0].total;

    const result = {
      umbrella: umbrellas[0],
      rental_history: history
    };

    return ResponseHandler.success(res, 200, 'Umbrella history retrieved successfully', result);
  })
);

/**
 * Update umbrella status (for maintenance)
 * PUT /api/v1/umbrellas/:id/status
 */
router.put('/:id/status',
  ValidationUtils.idParamValidation(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, notes } = req.body;

    // Validate status
    const validStatuses = ['available', 'maintenance', 'damaged', 'lost'];
    if (!validStatuses.includes(status)) {
      return ResponseHandler.error(res, 400, 'Invalid status. Must be one of: available, maintenance, damaged, lost');
    }

    // Check if umbrella exists
    const umbrellaQuery = `SELECT id, serial_number, status as current_status FROM umbrellas WHERE id = ?`;
    const umbrellas = await DatabaseUtils.executeQuery(umbrellaQuery, [id]);
    
    if (umbrellas.length === 0) {
      return ResponseHandler.notFound(res, 'Umbrella not found');
    }

    const umbrella = umbrellas[0];

    // If changing from rented to maintenance/damaged/lost, check if it's currently rented
    if (umbrella.current_status === 'rented' && status !== 'available') {
      const activeRentalQuery = `
        SELECT id FROM rentals 
        WHERE umbrella_id = ? AND status = 'active'
      `;
      const activeRentals = await DatabaseUtils.executeQuery(activeRentalQuery, [id]);
      
      if (activeRentals.length > 0) {
        return ResponseHandler.error(res, 400, 'Cannot change status of umbrella that is currently rented');
      }
    }

    // Update umbrella status
    const updateQuery = `
      UPDATE umbrellas 
      SET status = ?, updated_at = NOW()
      WHERE id = ?
    `;
    
    await DatabaseUtils.executeQuery(updateQuery, [status, id]);

    // Update kiosk available count if status changed to/from available
    if (umbrella.current_status === 'available' && status !== 'available') {
      // Decrease available count
      const decreaseQuery = `
        UPDATE kiosks 
        SET available_umbrellas = available_umbrellas - 1, updated_at = NOW()
        WHERE id = (SELECT kiosk_id FROM umbrellas WHERE id = ?)
      `;
      await DatabaseUtils.executeQuery(decreaseQuery, [id]);
    } else if (umbrella.current_status !== 'available' && status === 'available') {
      // Increase available count
      const increaseQuery = `
        UPDATE kiosks 
        SET available_umbrellas = available_umbrellas + 1, updated_at = NOW()
        WHERE id = (SELECT kiosk_id FROM umbrellas WHERE id = ?)
      `;
      await DatabaseUtils.executeQuery(increaseQuery, [id]);
    }

    const result = {
      umbrella_id: id,
      serial_number: umbrella.serial_number,
      previous_status: umbrella.current_status,
      new_status: status,
      notes
    };

    return ResponseHandler.success(res, 200, 'Umbrella status updated successfully', result);
  })
);

/**
 * Get umbrella statistics
 * GET /api/v1/umbrellas/stats
 */
router.get('/stats',
  asyncHandler(async (req, res) => {
    const { kiosk_id } = req.query;

    const whereConditions: string[] = [];
    const params: any[] = [];
    
    if (kiosk_id) {
      whereConditions.push('kiosk_id = ?');
      params.push(kiosk_id);
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const statsQuery = `
      SELECT 
        COUNT(*) as total_umbrellas,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
        SUM(CASE WHEN status = 'rented' THEN 1 ELSE 0 END) as rented,
        SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance,
        SUM(CASE WHEN status = 'damaged' THEN 1 ELSE 0 END) as damaged,
        SUM(CASE WHEN status = 'lost' THEN 1 ELSE 0 END) as lost,
        AVG(rental_count) as avg_rental_count,
        MAX(rental_count) as max_rental_count
      FROM umbrellas 
      ${whereClause}
    `;
    
    const stats = await DatabaseUtils.executeQuery(statsQuery, params);

    return ResponseHandler.success(res, 200, 'Umbrella statistics retrieved successfully', stats[0]);
  })
);

export default router; 