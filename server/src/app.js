import cors from 'cors';
import express from 'express';
import mongoSanitize from 'express-mongo-sanitize';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRoutes } from './routes/index.js';

export const app = express();

// Behind the host's proxy the client address, used by the login limiter, is in X-Forwarded-For.
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

// The client is served from another origin, so API responses must be readable cross-origin.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.CLIENT_ORIGIN, exposedHeaders: ['Content-Disposition'] }));
app.use(express.json({ limit: '100kb' }));
// Zod already rejects unexpected shapes; this strips $ and . keys before they reach a query.
app.use(mongoSanitize());
if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
