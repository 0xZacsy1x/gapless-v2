import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

// The existing Neon HTTP client cannot run interactive Drizzle transactions.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL ||
    'postgresql://build_dummy:build_dummy@ep-build-dummy.aws.neon.tech/neondb?sslmode=require',
  max: 5,
});

export const transactionDb = drizzle(pool, { schema });
