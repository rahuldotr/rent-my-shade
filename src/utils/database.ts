import { Knex } from 'knex';
import { db } from '../config/database';
import { logEvent } from './logger';
import { DatabaseError } from '../middleware/errorHandler';

interface WhereClauseResult {
  whereClause: string;
  params: any[];
}

interface LimitClauseResult {
  limitClause: string;
  offset: number;
  limit: number;
}

interface MySQLResult {
  insertId?: number;
  affectedRows?: number;
  [key: string]: any;
}

class DatabaseUtils {
  static async executeQuery(query: string, params: any[] = []): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      const result = await db.raw(query, params);
      const executionTime = Date.now() - startTime;
      
      logEvent.dbQuery(query, params, executionTime);
      
      return result[0];
    } catch (error) {
      const executionTime = Date.now() - startTime;
      
      logEvent.dbError(error as Error, query);
      
      throw new DatabaseError(`Database query failed: ${(error as Error).message}`, error);
    }
  }

  static async executeTransaction(callback: (trx: Knex.Transaction) => Promise<any>): Promise<any> {
    const startTime = Date.now();
    
    try {
      const result = await db.transaction(async (trx) => {
        return await callback(trx);
      });
      
      const executionTime = Date.now() - startTime;
      logEvent.dbQuery('Transaction completed', [], executionTime);
      
      return result;
    } catch (error) {
      const executionTime = Date.now() - startTime;
      logEvent.dbError(error as Error, 'Transaction failed');
      
      throw new DatabaseError(`Transaction failed: ${(error as Error).message}`, error);
    }
  }

  static async executeQueryInTransaction(trx: Knex.Transaction, query: string, params: any[] = []): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      const result = await trx.raw(query, params);
      const executionTime = Date.now() - startTime;
      
      logEvent.dbQuery(`Transaction Query: ${query}`, params, executionTime);
      
      return result[0];
    } catch (error) {
      const executionTime = Date.now() - startTime;
      logEvent.dbError(error as Error, query);
      
      throw new DatabaseError(`Transaction query failed: ${(error as Error).message}`, error);
    }
  }

  static buildWhereClause(conditions: Record<string, any>): WhereClauseResult {
    const whereConditions: string[] = [];
    const params: any[] = [];
    
    for (const [field, value] of Object.entries(conditions)) {
      if (value !== undefined && value !== null) {
        whereConditions.push(`${field} = ?`);
        params.push(value);
      }
    }
    
    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}` 
      : '';
    
    return { whereClause, params };
  }

  static buildOrderByClause(sortBy?: string, sortOrder: string = 'ASC'): string {
    if (!sortBy) return '';
    
    const validSortOrder = ['ASC', 'DESC'].includes(sortOrder.toUpperCase()) 
      ? sortOrder.toUpperCase() 
      : 'ASC';
    
    return `ORDER BY ${sortBy} ${validSortOrder}`;
  }

  static buildLimitClause(page: number = 1, limit: number = 10): LimitClauseResult {
    const offset = (page - 1) * limit;
    return {
      limitClause: `LIMIT ${limit} OFFSET ${offset}`,
      offset,
      limit
    };
  }

  static async getTotalCount(tableName: string, conditions: Record<string, any> = {}): Promise<number> {
    const { whereClause, params } = this.buildWhereClause(conditions);
    const query = `SELECT COUNT(*) as total FROM ${tableName} ${whereClause}`;
    
    const result = await this.executeQuery(query, params);
    return result[0]?.total || 0;
  }

  static async recordExists(tableName: string, conditions: Record<string, any>): Promise<boolean> {
    const { whereClause, params } = this.buildWhereClause(conditions);
    const query = `SELECT 1 FROM ${tableName} ${whereClause} LIMIT 1`;
    
    const result = await this.executeQuery(query, params);
    return result.length > 0;
  }

  static async insertRecord(tableName: string, data: Record<string, any>): Promise<number> {
    const fields = Object.keys(data);
    const values = Object.values(data);
    const placeholders = fields.map(() => '?').join(', ');
    
    const query = `INSERT INTO ${tableName} (${fields.join(', ')}) VALUES (${placeholders})`;
    
    const result = await this.executeQuery(query, values) as MySQLResult[];
    return result[0]?.insertId || 0;
  }

  static async updateRecord(tableName: string, data: Record<string, any>, conditions: Record<string, any>): Promise<number> {
    const setFields = Object.keys(data).map(field => `${field} = ?`).join(', ');
    const setValues = Object.values(data);
    
    const { whereClause, params } = this.buildWhereClause(conditions);
    const allParams = [...setValues, ...params];
    
    const query = `UPDATE ${tableName} SET ${setFields} ${whereClause}`;
    
    const result = await this.executeQuery(query, allParams) as MySQLResult[];
    return result[0]?.affectedRows || 0;
  }

  static async deleteRecord(tableName: string, conditions: Record<string, any>): Promise<number> {
    const { whereClause, params } = this.buildWhereClause(conditions);
    const query = `DELETE FROM ${tableName} ${whereClause}`;
    
    const result = await this.executeQuery(query, params) as MySQLResult[];
    return result[0]?.affectedRows || 0;
  }
}

export default DatabaseUtils; 