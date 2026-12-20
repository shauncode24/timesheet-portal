import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { addDays, formatDate } from '../../utils/dates.js';

const tick = { fill: 'var(--color-ink-muted)', fontSize: 12 };

// The API lists only days with time; the chart needs the gaps too.
function fillDays(byDay, from, to) {
  const hours = new Map(byDay.map((day) => [day.date, day.hours]));
  const days = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    days.push({ date, hours: hours.get(date) ?? 0 });
  }
  return days;
}

export default function DailyBars({ byDay, from, to }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={fillDays(byDay, from, to)} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
        <CartesianGrid vertical={false} stroke="var(--color-line)" />
        <XAxis
          dataKey="date"
          tick={tick}
          tickLine={false}
          minTickGap={24}
          tickFormatter={(date) => formatDate(date, { day: 'numeric', month: 'short' })}
        />
        <YAxis tick={tick} tickLine={false} axisLine={false} domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} />
        <ReferenceLine y={8} stroke="var(--color-ink-muted)" strokeDasharray="4 4" />
        <Tooltip
          cursor={{ fill: 'var(--color-surface-muted)' }}
          labelFormatter={(date) => formatDate(date)}
          formatter={(hours) => [`${hours} h`, 'Logged']}
        />
        <Bar
          dataKey="hours"
          fill="var(--color-accent)"
          maxBarSize={24}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
