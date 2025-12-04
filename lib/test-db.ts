import { Client } from 'pg';

export async function testConnection() {

    const client = new Client({
        connectionString: process.env.POSTGRES_URLx,
        ssl: {
            rejectUnauthorized: false,
            },
        });

    try {
        await client.connect();
        const res = await client.query('SELECT NOW()');
        console.log('✅ Connected to database at:', res.rows[0].now);
    } catch (err) {
        console.error('❌ Database connection failed:', err);
    } finally {
        await client.end();
    }
}