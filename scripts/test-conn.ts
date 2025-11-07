import dotenv from 'dotenv';

import { testConnection } from "@/lib/test-db";

dotenv.config({
    path: `.env.local`,
});

(async () => {
    await testConnection();
    console.log('Test Completed')
    process.exit(0)
})();