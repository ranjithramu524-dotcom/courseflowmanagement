import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { useTheme } from '../../context/ThemeContext';

const COLORS = {
  Male: '#9F0E26',
  Female: '#E11D48',
  Other: '#F97316',
};

export default function GenderDonutChart({ genderStats = { Male: 0, Female: 0, Other: 0 } }) {
  const { isDark } = useTheme();
  const total = (genderStats.Male || 0) + (genderStats.Female || 0) + (genderStats.Other || 0);

  const chartData = [
    { name: 'Male', value: genderStats.Male || 0 },
    { name: 'Female', value: genderStats.Female || 0 },
    { name: 'Other', value: genderStats.Other || 0 },
  ].filter((item) => item.value > 0);

  if (total === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No gender statistics available yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={84}
              paddingAngle={4}
              strokeWidth={0}
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={COLORS[entry.name]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#1D1014' : '#FFFFFF',
                borderColor: isDark ? 'rgba(253,164,179,0.22)' : 'rgba(254,199,208,1)',
                borderRadius: '12px',
                fontSize: '12px',
                color: isDark ? '#FFF1F3' : '#13090C',
              }}
              formatter={(value, name) => [`${value} (${Math.round((value / total) * 100)}%)`, name]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{total}</span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Total
          </span>
        </div>
      </div>

      <div className="mt-2 grid w-full grid-cols-3 gap-2">
        {['Male', 'Female', 'Other'].map((label) => {
          const count = genderStats[label] || 0;
          const pct = total ? Math.round((count / total) * 100) : 0;
          return (
            <div
              key={label}
              className="rounded-xl border border-rose-100 bg-rose-50/50 px-3 py-2 text-center dark:border-rose-900/40 dark:bg-obsidian-900/60"
            >
              <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-rose-100">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: COLORS[label] }}
                />
                {label}
              </div>
              <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                {count} <span className="text-xs font-normal text-slate-400">({pct}%)</span>
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
