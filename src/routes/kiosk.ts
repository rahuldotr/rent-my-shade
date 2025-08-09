import express, { Request, Response, NextFunction } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import ResponseHandler from '../utils/responseHandler';
import DatabaseUtils from '../utils/database';
import ValidationUtils from '../utils/validation';

const router = express.Router();

/**
 * Get all kiosks
 * GET /api/v1/kiosks
 */
router.get('/',
  ValidationUtils.paginationRules(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req: Request, res: Response) => {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

    // Build WHERE clause
    const whereConditions: string[] = [];
    const params: any[] = [];
    
    if (status) {
      whereConditions.push('status = ?');
      params.push(status);
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get kiosks with pagination
    const kiosksQuery = `
      SELECT * FROM kiosks 
      ${whereClause}
      ORDER BY name ASC
      LIMIT ? OFFSET ?
    `;
    
    const kiosks = await DatabaseUtils.executeQuery(
      kiosksQuery, 
      [...params, parseInt(limit.toString()), offset]
    );

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total FROM kiosks ${whereClause}
    `;
    
    const countResult = await DatabaseUtils.executeQuery(countQuery, params);
    const total = countResult[0].total;

    return ResponseHandler.paginated(res, kiosks, Number(page), Number(limit), total, 'Kiosks retrieved successfully');
  })
);

/**
 * Get kiosk by ID
 * GET /api/v1/kiosks/:id
 */
router.get('/:id',
  ValidationUtils.idParamValidation(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const query = `
      SELECT * FROM kiosks WHERE id = ?
    `;
    
    const kiosks = await DatabaseUtils.executeQuery(query, [id]);
    
    if (kiosks.length === 0) {
      return ResponseHandler.notFound(res, 'Kiosk not found');
    }

    return ResponseHandler.success(res, 200, 'Kiosk retrieved successfully', kiosks[0]);
  })
);

/**
 * Get umbrellas for a specific kiosk
 * GET /api/v1/kiosks/:id/umbrellas
 */
router.get('/:id/umbrellas',
  ValidationUtils.idParamValidation(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status, page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;

    // First check if kiosk exists
    const kioskQuery = `SELECT id, name FROM kiosks WHERE id = ?`;
    const kiosks = await DatabaseUtils.executeQuery(kioskQuery, [id]);
    
    if (kiosks.length === 0) {
      return ResponseHandler.notFound(res, 'Kiosk not found');
    }

    // Build WHERE clause for umbrellas
    const whereConditions: string[] = ['kiosk_id = ?'];
    const params: any[] = [id];
    
    if (status) {
      whereConditions.push('status = ?');
      params.push(status);
    }
    
    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    // Get umbrellas with pagination
    const umbrellasQuery = `
      SELECT * FROM umbrellas 
      ${whereClause}
      ORDER BY serial_number ASC
      LIMIT ? OFFSET ?
    `;
    
    const umbrellas = await DatabaseUtils.executeQuery(
      umbrellasQuery, 
      [...params, parseInt(limit.toString()), offset]
    );

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total FROM umbrellas ${whereClause}
    `;
    
    const countResult = await DatabaseUtils.executeQuery(countQuery, params);
    const total = countResult[0].total;

    const result = {
      kiosk: kiosks[0],
      umbrellas,
      summary: {
        total_umbrellas: total,
        available: umbrellas.filter((u: any) => u.status === 'available').length,
        rented: umbrellas.filter((u: any) => u.status === 'rented').length,
        maintenance: umbrellas.filter((u: any) => u.status === 'maintenance').length
      }
    };

    return ResponseHandler.success(res, 200, 'Kiosk umbrellas retrieved successfully', result);
  })
);

/**
 * Get kiosk statistics
 * GET /api/v1/kiosks/:id/stats
 */
router.get('/:id/stats',
  ValidationUtils.idParamValidation(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    // Check if kiosk exists
    const kioskQuery = `SELECT id, name FROM kiosks WHERE id = ?`;
    const kiosks = await DatabaseUtils.executeQuery(kioskQuery, [id]);
    
    if (kiosks.length === 0) {
      return ResponseHandler.notFound(res, 'Kiosk not found');
    }

    // Get umbrella statistics
    const umbrellaStatsQuery = `
      SELECT 
        COUNT(*) as total_umbrellas,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available,
        SUM(CASE WHEN status = 'rented' THEN 1 ELSE 0 END) as rented,
        SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance,
        SUM(CASE WHEN status = 'damaged' THEN 1 ELSE 0 END) as damaged,
        SUM(CASE WHEN status = 'lost' THEN 1 ELSE 0 END) as lost
      FROM umbrellas 
      WHERE kiosk_id = ?
    `;
    
    const umbrellaStats = await DatabaseUtils.executeQuery(umbrellaStatsQuery, [id]);

    // Get rental statistics for today
    const todayRentalsQuery = `
      SELECT 
        COUNT(*) as today_rentals,
        SUM(total_amount) as today_revenue
      FROM rentals 
      WHERE kiosk_id = ? 
      AND DATE(created_at) = CURDATE()
    `;
    
    const todayStats = await DatabaseUtils.executeQuery(todayRentalsQuery, [id]);

    // Get active rentals
    const activeRentalsQuery = `
      SELECT COUNT(*) as active_rentals
      FROM rentals 
      WHERE kiosk_id = ? AND status = 'active'
    `;
    
    const activeRentals = await DatabaseUtils.executeQuery(activeRentalsQuery, [id]);

    const stats = {
      kiosk: kiosks[0],
      umbrella_stats: umbrellaStats[0],
      today_stats: todayStats[0],
      active_rentals: activeRentals[0].active_rentals
    };

    return ResponseHandler.success(res, 200, 'Kiosk statistics retrieved successfully', stats);
  })
);

/**
 * Get nearby kiosks (for future location-based features)
 * GET /api/v1/kiosks/nearby
 */
router.get('/nearby',
  ValidationUtils.nearbyKiosksRules(),
  ValidationUtils.handleValidationErrors,
  asyncHandler(async (req: Request, res: Response) => {
    const { latitude, longitude, radius = 5 } = req.query; // radius in km

    // Validation is now handled above

    // Calculate distance using Haversine formula
    const distanceQuery = `
      SELECT 
        *,
        (
          6371 * acos(
            cos(radians(?)) * cos(radians(latitude)) * 
            cos(radians(longitude) - radians(?)) + 
            sin(radians(?)) * sin(radians(latitude))
          )
        ) AS distance
      FROM kiosks 
      WHERE status = 'active'
      HAVING distance <= ?
      ORDER BY distance ASC
    `;
    
    const nearbyKiosks = await DatabaseUtils.executeQuery(distanceQuery, [
      parseFloat(latitude as string), 
      parseFloat(longitude as string), 
      parseFloat(latitude as string), 
      parseFloat(radius as string)
    ]);

    return ResponseHandler.success(res, 200, 'Nearby kiosks retrieved successfully', nearbyKiosks);
  })
);

export default router; 