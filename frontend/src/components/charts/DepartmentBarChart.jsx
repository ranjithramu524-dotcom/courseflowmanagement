import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';

const BAR_COLORS = [
  '#C8102E',
  '#E11D48',
  '#9F0E26',
  '#F43F5E',
  '#BE123C',
  '#DC2626',
  '#FB7185',
  '#7F0D22',
];

export default function DepartmentBarChart({ data = [] }) {
  const { isDark } = useTheme();

  if (!data.length) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No department data available yet.
      </div>
    );
  }

  const formatted = data.map((item) => ({
    ...item,
    shortName:
      item.department.length > 14
        ? `${item.department.slice(0, 12)}…`
        : item.department,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={formatted} margin={{ top: 10, right: 12, left: -12, bottom: 12 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke={isDark ? 'rgba(253,164,179,0.12)' : 'rgba(19,9,12,0.07)'}
          />
          <XAxis
            dataKey="shortName"
            tick={{ fill: isDark ? '#FDA4B3' : '#64748B', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: isDark ? '#FDA4B3' : '#64748B', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: isDark ? 'rgba(225,29,72,0.12)' : 'rgba(200,16,46,0.06)' }}
            contentStyle={{
              backgroundColor: isDark ? '#1D1014' : '#FFFFFF',
              borderColor: isDark ? 'rgba(253,164,179,0.22)' : 'rgba(254,199,208,1)',
              borderRadius: '12px',
              fontSize: '12px',
              color: isDark ? '#FFF1F3' : '#13090C',
            }}
            formatter={(value, _name, props) => [
              `${value} students (${props.payload.active} active)`,
              props.payload.department,
            ]}
          />
          <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={44}>
            {formatted.map((entry, idx) => (
              <Cell key={entry.department} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
