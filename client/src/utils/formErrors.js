// Puts the server's field errors on the matching react-hook-form fields.
export function applyServerErrors(error, setError, fields) {
  let applied = false;
  for (const { field, message } of error.details ?? []) {
    if (fields.includes(field)) {
      setError(field, { type: 'server', message });
      applied = true;
    }
  }
  if (!applied) setError('root', { message: error.message });
}
