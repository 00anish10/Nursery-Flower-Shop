import { Pool } from 'pg';

const dbPassword = process.env.DB_PASSWORD;
if (!process.env.DB_USER && !dbPassword) {
  console.warn('⚠️  Using default database credentials. Set DB_USER/DB_PASSWORD in .env for production.');
}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'bloom_roots',
  user: process.env.DB_USER || 'bloom_user',
  password: dbPassword || 'bloom_pass_2024',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Unexpected pool error:', err);
});

export async function query(text: string, params?: any[]) {
  const start = Date.now();
  const result = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.NODE_ENV === 'development') {
    console.log(`Query (${duration}ms): ${text.substring(0, 80)}...`);
  }
  return result;
}

export async function getClient() {
  const client = await pool.connect();
  return client;
}

export default pool;
