import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || '',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()),
  rateWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60000,
  rateMax: Number(process.env.RATE_LIMIT_MAX) || 120,
};
