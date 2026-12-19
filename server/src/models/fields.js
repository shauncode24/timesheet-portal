import { isValidDate } from '../utils/dateUtils.js';

export const dateString = (options = {}) => ({
  type: String,
  validate: {
    validator: (value) => value == null || isValidDate(value),
    message: 'Must be a valid YYYY-MM-DD date',
  },
  ...options,
});

export const integerValidator = {
  validator: Number.isInteger,
  message: 'Must be a whole number',
};
