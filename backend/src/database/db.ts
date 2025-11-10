import { Pool, QueryResult } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

let pool: Pool | null = null;

export async function initDatabase(): Promise<Pool> {
  if (pool) return pool;

  pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'fileupload',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  });

  // Test connection
  try {
    await pool.query('SELECT NOW()');
    console.log('✅ PostgreSQL connected');
  } catch (error) {
    console.error('❌ Failed to connect to PostgreSQL:', error);
    throw error;
  }

  // Create tables
  await pool.query(`
    CREATE TABLE IF NOT EXISTS uploads (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      total_chunks INTEGER NOT NULL,
      file_size BIGINT DEFAULT 0,
      received_chunks TEXT DEFAULT '[]',
      file_hash TEXT,
      status TEXT DEFAULT 'uploading',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS chunks (
      id SERIAL PRIMARY KEY,
      upload_id TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      chunk_hash TEXT NOT NULL,
      file_path TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (upload_id) REFERENCES uploads (id) ON DELETE CASCADE,
      UNIQUE (upload_id, chunk_index)
    );
  `);

  console.log('✅ Database initialized');
  return pool;
}

export function getDatabase(): Pool {
  if (!pool) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return pool;
}

// Helper functions to maintain compatibility with sqlite interface
export async function dbGet<T>(query: string, params: any[] = []): Promise<T | undefined> {
  const result = await pool!.query(query, params);
  return result.rows[0] as T | undefined;
}

export async function dbAll<T>(query: string, params: any[] = []): Promise<T[]> {
  const result = await pool!.query(query, params);
  return result.rows as T[];
}

export async function dbRun(query: string, params: any[] = []): Promise<QueryResult> {
  return await pool!.query(query, params);
}
