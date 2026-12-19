import fs from 'node:fs';

if (fs.existsSync('.env')) process.loadEnvFile('.env');
process.env.NODE_ENV = 'test';
process.env.OTP_MODE = 'fixed';
process.env.CASHFREE_APP_ID = '';
process.env.CASHFREE_SECRET_KEY = '';
