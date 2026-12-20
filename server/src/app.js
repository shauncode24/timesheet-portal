import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRoutes } from './routes/index.js';

export const app = express();

// Behind the host's proxy the client address, used by the login limiter, is in X-Forwarded-For.
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(cors({ origin: env.CLIENT_ORIGIN, exposedHeaders: ['Content-Disposition'] }));
app.use(express.json({ limit: '100kb' }));
if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
