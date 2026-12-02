import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { openapi } from './utils/openapi.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: '100kb' }));
app.use(
  '/api',
  rateLimit({ windowMs: env.rateWindowMs, max: env.rateMax, standardHeaders: true, legacyHeaders: false })
);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
