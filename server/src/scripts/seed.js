import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { seedFirstAdmin, FIRST_ADMIN } from './firstAdmin.js';

try {
  await connectDb(env.MONGODB_URI);
  const created = await seedFirstAdmin();
  console.log(created ? `Created admin ${FIRST_ADMIN.email}` : 'An admin already exists');
} catch (error) {
  console.error(`Seeding failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
