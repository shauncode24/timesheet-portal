# TimeSheet Portal

## Project name and description

TimeSheet Portal is a MERN application where employees log daily time against projects and tasks, managers approve days and read monthly reports, and the daily-hours rules are enforced by the system.

> Work in progress. The foundation (server, client, data models) is built; features are being added.

## Features and functionality

## Technologies used

- **Server:** Node.js, Express 4, MongoDB with Mongoose, Zod, morgan
- **Client:** React, Vite, React Router, TanStack Query, Axios, Tailwind CSS
- **Testing:** Jest, Supertest, mongodb-memory-server

## Application architecture

The server is layered: `routes → controllers → services → models`. Controllers handle HTTP only; business rules live in services.

```
server/src/   config, models, routes, controllers, services, middleware, validators, utils, scripts
server/tests/ unit, integration, helpers
client/src/   api, components, context, hooks, pages, routes, styles, utils
```

## Setup and installation instructions

Requirements: Node.js 20.19 or later, and MongoDB (local or an Atlas cluster).

```bash
cd server
npm install
cp .env.example .env   # set MONGODB_URI, and JWT_SECRET to a random string of 32+ characters

cd ../client
npm install
cp .env.example .env
```

## Instructions to run the application

Run each in its own terminal:

```bash
cd server && npm run dev   # API on http://localhost:5000/api
cd client && npm run dev   # app on http://localhost:5173
```

`GET /api/health` reports the API and database status.

## Demo credentials

## Screenshots or demonstration

## AI development experience (Code0)

## Tasks where I used Code0

## Testing

```bash
cd server && npm test
```

The tests use an in-memory MongoDB. The first run downloads a MongoDB binary, which can take several minutes. To use an installed one instead, set `MONGOMS_SYSTEM_BINARY` to the path of `mongod`.

## Known limitations

## Live demo
