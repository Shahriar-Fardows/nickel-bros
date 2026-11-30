import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import { env } from './config/env.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middlewares/error.js';
import { UPLOAD_DIR } from './middlewares/upload.js';

const app = express();

app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.clientUrls.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

if (!env.isProd) app.use(morgan('dev'));

app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 1000 }));

/**
 * Uploaded media is served straight off this server. Filenames carry a random
 * suffix and are never reused, so they can be cached hard.
 */
app.use(
  '/uploads',
  express.static(UPLOAD_DIR, {
    maxAge: env.isProd ? '365d' : 0,
    immutable: env.isProd,
    index: false,
    dotfiles: 'deny',
  })
);

app.use(env.apiPrefix, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
