import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { openapiSpec } from '../docs/openapi.js';

const router = express.Router();

/**
 * Swagger UI ships inline styles and scripts, which the app-wide helmet CSP
 * blocks. Relax it here only — nothing on this route reads user data.
 */
router.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
      },
    },
  })
);

/** Raw spec — feed it to Postman, Insomnia, or an SDK generator. */
router.get('/openapi.json', (req, res) => res.json(openapiSpec));

router.use(
  '/',
  swaggerUi.serve,
  swaggerUi.setup(openapiSpec, {
    customSiteTitle: 'Nickel Bros API',
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      tagsSorter: 'alpha',
      tryItOutEnabled: true,
    },
  })
);

export default router;
