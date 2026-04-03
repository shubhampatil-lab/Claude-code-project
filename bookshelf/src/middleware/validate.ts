import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../errors/errors.js';

export function validate(schema: ZodSchema, source: 'body' | 'query' | 'params') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const zodError = result.error as ZodError;
      const details = zodError.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      throw new ValidationError(details);
    }
    // Express 5 makes req.query and req.params read-only getters.
    // Store validated/transformed data on res.locals for controllers to use.
    if (!res.locals.validated) res.locals.validated = {};
    res.locals.validated[source] = result.data;

    // For body, we can still assign directly
    if (source === 'body') {
      req.body = result.data;
    }
    next();
  };
}
