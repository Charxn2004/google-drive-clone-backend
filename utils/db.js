import dotenv from 'dotenv';
dotenv.config();

import pkg from 'pg';
const { Pool } = pkg;

// Make PostgreSQL optional. Most of the app uses Supabase client directly.
let pool = null;
const dbUrl = process.env.DATABASE_URL;

if (dbUrl) {
  pool = new Pool({
    connectionString: dbUrl,
    ssl: {
      require: true,
      rejectUnauthorized: false, // Supabase usually requires SSL
    },
  });
}

export const connectDB = async () => {
  if (!dbUrl) {
    console.warn('⚠️ Skipping PostgreSQL connection: DATABASE_URL not set. Using Supabase client only.');
    return;
  }

  try {
    await pool.connect();
    console.log('✅ Connected to Supabase PostgreSQL');
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
    // Do not exit; continue using Supabase JS client for data access
  }
};

export default pool;
