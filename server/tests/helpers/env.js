// Runs before each test file, so config/env.js sees a complete environment.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/unused';
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
