import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { seedDemoData } from './demoData.js';

try {
  await connectDb(env.MONGODB_URI);
  const { people, projects, newDays } = await seedDemoData();
  console.log(`Seeded ${people} people and ${projects} projects; added ${newDays} timesheet days`);
} catch (error) {
  console.error(`Seeding failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
