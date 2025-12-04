// import dotenv from 'dotenv';
// import { Client } from 'pg';
// import { readFileSync } from 'fs';
// import { join } from 'path';
// dotenv.config({ path: '.env.local' });
//
// async function runMigration() {
//     const connectionString = process.env.POSTGRES_URLx;
//     if (!connectionString) {
//         console.error('❌ POSTGRES_URL not found in .env.local');
//         process.exit(1);
//     }
//
//     const client = new Client({
//         connectionString,
//         ssl: {
//             rejectUnauthorized: false
//         }
//     });
//
//     try {
//         console.log('🔄 Running seed data...');
//         console.log('Connecting to database...');
//
//         await client.connect();
//         console.log('✅ Connected!');
//
//         const migrationSQL = readFileSync(
//             join(process.cwd(), 'lib', 'migrations', '002_data_creation.sql'),
//             'utf-8'
//         );
//
//         await client.query(migrationSQL);
//         console.log('✅ Seed data inserted successfully!');
//
//     } catch (error) {
//         console.error('❌ Seeding failed:', error);
//         process.exit(1);
//
//     } finally {
//         await client.end();
//         process.exit(0);
//     }
// }
//
// runMigration();
