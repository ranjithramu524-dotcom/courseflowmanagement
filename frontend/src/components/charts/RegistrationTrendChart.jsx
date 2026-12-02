import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';

export default function RegistrationTrendChart({ data = [] }) {
  const { isDark } = useTheme();

  if (!data.length) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No registration timeline data yet.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
          <defs>
            <linearGradient id="crimsonAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#C8102E" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#C8102E" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="roseAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke={isDark ? 'rgba(253,164,179,0.12)' : 'rgba(19,9,12,0.07)'}
          />
          <XAxis
            dataKey="label"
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
            contentStyle={{
              backgroundColor: isDark ? '#1D1014' : '#FFFFFF',
              borderColor: isDark ? 'rgba(253,164,179,0.22)' : 'rgba(254,199,208,1)',
              borderRadius: '12px',
              fontSize: '12px',
              color: isDark ? '#FFF1F3' : '#13090C',
            }}
          />
          <Area
            type="monotone"
            dataKey="registrations"
            name="Registrations"
            stroke="#C8102E"
            strokeWidth={2.8}
            fillOpacity={1}
            fill="url(#crimsonAreaGrad)"
          />
          <Area
            type="monotone"
            dataKey="admissions"
            name="Admissions"
            stroke="#F43F5E"
            strokeWidth={2.2}
            fillOpacity={1}
            fill="url(#roseAreaGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
