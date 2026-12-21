import { DayTimesheet } from '../models/DayTimesheet.js';
import { TimesheetEntry } from '../models/TimesheetEntry.js';

const keyOf = (employeeId, workDate) => `${employeeId}|${workDate}`;

// Spec 7.6: totalMinutes is the atomic counter for the daily cap, and the entries are the
// truth. This recomputes every day from its entries and lists the days where they disagree.
export async function findMismatches() {
  const [sums, days] = await Promise.all([
    TimesheetEntry.aggregate([
      { $group: { _id: { employeeId: '$employeeId', workDate: '$workDate' }, minutes: { $sum: '$minutes' } } },
    ]),
    DayTimesheet.find({}, 'employeeId workDate totalMinutes').lean(),
  ]);

  const expected = new Map(sums.map((s) => [keyOf(s._id.employeeId, s._id.workDate), s]));
  const mismatches = [];

  for (const day of days) {
    const key = keyOf(day.employeeId, day.workDate);
    const actual = expected.get(key)?.minutes ?? 0;
    expected.delete(key);
    if (actual !== day.totalMinutes) {
      mismatches.push({
        employeeId: day.employeeId,
        workDate: day.workDate,
        stored: day.totalMinutes,
        expected: actual,
      });
    }
  }
  // Whatever is left has entries but no day record at all.
  for (const { _id, minutes } of expected.values()) {
    mismatches.push({ employeeId: _id.employeeId, workDate: _id.workDate, stored: null, expected: minutes });
  }

  return { checked: days.length, mismatches };
}

// Writes the recomputed total back. Only the counter is touched: never an entry or a status.
export async function repairMismatches(mismatches) {
  if (mismatches.length === 0) return 0;
  const result = await DayTimesheet.bulkWrite(
    mismatches.map(({ employeeId, workDate, expected }) => ({
      updateOne: {
        filter: { employeeId, workDate },
        update: { $set: { totalMinutes: expected }, $setOnInsert: { status: 'draft' } },
        upsert: true,
      },
    })),
  );
  return result.modifiedCount + result.upsertedCount;
}

export async function reconcile({ fix = false } = {}) {
  const { checked, mismatches } = await findMismatches();
  const repaired = fix ? await repairMismatches(mismatches) : 0;
  return { checked, mismatches, repaired };
}
