import { sql } from '@vercel/postgres';

export async function testConnection() {
    try {
        const { rows } = await sql `SELECT NOW();`;
        console.log('✅ Connected to Postgres! Current time:', rows[0].now);
        return true;
    } catch (err) {
        console.error('❌ Database connection failed:', err);
        return false;
    }
}