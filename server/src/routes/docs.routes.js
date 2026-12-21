import { Router } from 'express';
import { openapi } from '../docs/openapi.js';

export const docsRoutes = Router();

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' https://unpkg.com",
  "style-src 'self' https://unpkg.com 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src https://fonts.gstatic.com data:",
  "connect-src 'self'",
].join('; ');

docsRoutes.get('/', (req, res) => {
  res
    .set('Content-Security-Policy', contentSecurityPolicy)
    .type('html')
    .send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Timesheet Portal API docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script src="/api/docs/swagger-initializer.js"></script>
  </body>
</html>`);
});

docsRoutes.get('/openapi.json', (req, res) => {
  res.json(openapi);
});

docsRoutes.get('/swagger-initializer.js', (req, res) => {
  res
    .set('Content-Security-Policy', contentSecurityPolicy)
    .type('application/javascript')
    .send("SwaggerUIBundle({ url: '/api/docs/openapi.json', dom_id: '#swagger-ui' });");
});
