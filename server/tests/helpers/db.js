import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let server;

export async function startTestDb() {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri());
}

export async function stopTestDb() {
  await mongoose.disconnect();
  await server?.stop();
}
