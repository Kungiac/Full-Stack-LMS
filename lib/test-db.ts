import { Client } from 'pg';

export async function testConnection() {
    const client = new Client({
        connectionString: process.env.POSTGRES_URL,ssl:{rejectUnauthorized:false},
    });

    try {
        const res= await client.query(`SELECT NOW()`);
        console.log('✅ Connected to Postgres! Current time:', res.rows[0].now);
        return true;
    } catch (err) {
        console.error('❌ Database connection failed:', err);
    } finally {
        await client.end();
    }
}