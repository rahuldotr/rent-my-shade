import knex, { Knex } from 'knex';
import knexfile from '../knexfile';

const environment = process.env.NODE_ENV || 'development';
const config: Knex.Config = knexfile[environment];

const db: Knex = knex(config);

const testConnection = async (): Promise<void> => {
  try {
    await db.raw('SELECT 1');
    console.log('Database connection established successfully');
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
};

export { db, testConnection }; 