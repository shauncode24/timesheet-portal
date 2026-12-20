import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const ROW_HEIGHT = 36;

// One series, so one colour: the bar's label on the axis says which project it is.
export default function ShareChart({ projects }) {
  return (
    <ResponsiveContainer width="100%" height={projects.length * ROW_HEIGHT + 8}>
      <BarChart data={projects} layout="vertical" margin={{ top: 0, right: 48, bottom: 0, left: 0 }}>
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis
          type="category"
          dataKey="code"
          width={90}
          tickLine={false}
          axisLine={{ stroke: 'var(--color-line)' }}
          tick={{ fill: 'var(--color-ink-muted)', fontSize: 12 }}
        />
        <Tooltip
          cursor={{ fill: 'var(--color-surface-muted)' }}
          formatter={(share, name, item) => [`${share}% (${item.payload.hours} h)`, item.payload.name]}
        />
        <Bar
          dataKey="share"
          fill="var(--color-accent)"
          barSize={18}
          radius={[0, 4, 4, 0]}
          isAnimationActive={false}
        >
          <LabelList
            dataKey="share"
            position="right"
            formatter={(share) => `${share}%`}
            fill="var(--color-ink)"
            fontSize={12}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
