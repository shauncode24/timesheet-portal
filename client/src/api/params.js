// Blank filters are left out, so the API applies its defaults.
export const cleanParams = (filters) =>
  Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''));
