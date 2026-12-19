// Express 4 does not catch rejected promises, so controllers are wrapped with this.
export const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};
