import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let server;

export async function startTestDb() {
  // The default 10 s is too short when the binary is slow to launch (virus scan, synced folder).
  server = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
  await mongoose.connect(server.getUri());
}

export async function stopTestDb() {
  await mongoose.disconnect();
  await server?.stop();
}
