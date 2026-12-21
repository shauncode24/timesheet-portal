import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { reconcile } from '../services/reconcile.service.js';

// npm run reconcile          report only
// npm run reconcile -- --fix report, then repair the daily totals
const fix = process.argv.includes('--fix');

try {
  await connectDb(env.MONGODB_URI);
  const { checked, mismatches, repaired } = await reconcile({ fix });

  console.log(`Checked ${checked} days: ${mismatches.length} mismatch(es).`);
  for (const m of mismatches) {
    console.log(`  ${m.workDate} employee ${m.employeeId}: stored ${m.stored ?? 'no day record'}, entries add up to ${m.expected}`);
  }
  if (fix) console.log(`Repaired ${repaired} day(s).`);
  else if (mismatches.length > 0) console.log('Run "npm run reconcile -- --fix" to repair them.');

  // A report-only run that finds a problem fails, so a scheduler or CI step notices.
  process.exitCode = mismatches.length > 0 && !fix ? 1 : 0;
} catch (error) {
  console.error(`Reconcile failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDb();
}
