import { ApiError } from '../utils/ApiError.js';

/**
 * validate({ body: schema, query: schema, params: schema }) — zod schemas.
 * Parsed values replace the originals so defaults/coercion apply downstream.
 */
export const validate = (schemas) => (req, res, next) => {
  try {
    for (const key of ['body', 'query', 'params']) {
      if (!schemas[key]) continue;
      const parsed = schemas[key].parse(req[key]);
      if (key === 'query') Object.assign(req.query, parsed);
      else req[key] = parsed;
    }
    next();
  } catch (err) {
    if (err.name === 'ZodError') {
      const errors = err.errors.map((e) => ({ field: e.path.join('.'), message: e.message }));
      return next(ApiError.badRequest('Validation failed', errors));
    }
    next(err);
  }
};
