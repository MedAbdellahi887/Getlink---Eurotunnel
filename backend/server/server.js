import app from './app.js';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';

// Le serveur démarre immédiatement ; la base est connectée en arrière-plan.
app.listen(env.port, () => {
  console.log(`[api] http://localhost:${env.port}  (docs : /api-docs)`);
});
connectDb(env.mongoUri);
