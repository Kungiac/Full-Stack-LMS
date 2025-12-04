import { Client } from 'pg';
import * as tls from 'tls';

/**
 * Get a database client connection
 * Supports both Vercel Postgres and Supabase Postgres
 * Environment variables:
 * - POSTGRES_URL (Vercel Postgres)
 * - POSTGRES_URLx (alternative name)
 * - DATABASE_URL (common alternative)
 * - SUPABASE_DB_URL (Supabase direct connection)
 */
export async function getDbClient(): Promise<Client> {
  // Try multiple environment variable names for flexibility
  const connectionString =
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_URLx ||
    process.env.DATABASE_URL ||
    process.env.SUPABASE_DB_URL;

  if (!connectionString) {
    throw new Error(
      'Database connection string not found. Please set one of: POSTGRES_URL, POSTGRES_URLx, DATABASE_URL, or SUPABASE_DB_URL in your .env.local file'
    );
  }

  // Determine whether SSL is required by the connection string
  const sslRequired =
    connectionString.includes("sslmode=require") ||
    connectionString.includes("ssl=true") ||
    connectionString.includes("supabase.com");

  // Allow insecure TLS for development with Supabase
  // This is needed because Supabase uses self-signed certificates
  const allowInsecureTls = process.env.DB_ALLOW_INSECURE_TLS === "true" || connectionString.includes("supabase.com");

  // Configure SSL
  let ssl: any = undefined;
  
  if (sslRequired) {
    if (allowInsecureTls) {
      // For development with self-signed certificates
      ssl = {
        rejectUnauthorized: false,
        checkServerIdentity: () => undefined,
      };
    } else {
      ssl = true;
    }
  }

  const client = new Client({
    connectionString,
    ssl,
  });

  try {
    await client.connect();
    return client;
  } catch (error) {
    console.error('Failed to connect to database:', error);
    throw new Error(`Database connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Execute a database query with automatic connection management
 */
export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  const client = await getDbClient();
  try {
    const result = await client.query(text, params);
    return result.rows as T[];
  } finally {
    await client.end();
  }
}
