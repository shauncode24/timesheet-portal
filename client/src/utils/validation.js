// The same rules as the server (BR-19).
export const passwordRules = {
  required: 'Required',
  minLength: { value: 8, message: 'Must be at least 8 characters' },
  maxLength: { value: 72, message: 'Must be at most 72 characters' },
  validate: {
    letter: (value) => /[A-Za-z]/.test(value) || 'Must contain a letter',
    digit: (value) => /\d/.test(value) || 'Must contain a digit',
  },
};
