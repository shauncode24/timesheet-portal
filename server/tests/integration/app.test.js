import { jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { app } from '../../src/app.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { validate } from '../../src/middleware/validate.js';
import { startTestDb, stopTestDb } from '../helpers/db.js';

beforeAll(startTestDb, 600000);
afterAll(stopTestDb);

describe('GET /api/health', () => {
  it('reports a connected database', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { status: 'ok', database: 'connected' } });
  });
});

describe('GET /api/docs', () => {
  it('serves Swagger UI and the OpenAPI specification', async () => {
    const page = await request(app).get('/api/docs');
    expect(page.status).toBe(200);
    expect(page.text).toContain('swagger-ui');

    const spec = await request(app).get('/api/docs/openapi.json');
    expect(spec.status).toBe(200);
    expect(spec.body.openapi).toBe('3.0.3');
    expect(spec.body.paths['/health'].get).toBeDefined();
    expect(spec.body.paths['/health'].get.security).toEqual([]);
    expect(spec.body.paths['/timesheets/entries'].post).toBeDefined();
    expect(spec.body.components.securitySchemes.bearerAuth).toEqual({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });
  });
});

describe('error envelope', () => {
  const testApp = express();
  testApp.use(express.json());
  testApp.post('/validate', validate({ body: z.object({ name: z.string() }) }), (req, res) => {
    res.json(req.validated.body);
  });
  testApp.get('/crash', () => {
    throw new Error('secret internal detail');
  });
  testApp.use(errorHandler);

  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nope');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Resource not found' },
    });
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{bad');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('lists the invalid fields', async () => {
    const res = await request(testApp).post('/validate').send({});

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('name');
  });

  it('strips unknown keys', async () => {
    const res = await request(testApp).post('/validate').send({ name: 'a', extra: true });

    expect(res.body).toEqual({ name: 'a' });
  });

  it('hides internal error details', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(testApp).get('/crash');

    expect(res.status).toBe(500);
    expect(res.body.error).toEqual({ code: 'INTERNAL_ERROR', message: 'Something went wrong' });
    spy.mockRestore();
  });
});
