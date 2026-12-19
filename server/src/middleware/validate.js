const PARTS = ['params', 'query', 'body'];

// Parsed (and stripped) input is exposed on req.validated; a ZodError goes to the error handler.
export const validate = (schemas) => (req, res, next) => {
  const validated = {};
  for (const part of PARTS) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part]);
    if (!result.success) return next(result.error);
    validated[part] = result.data;
  }
  req.validated = validated;
  return next();
};
