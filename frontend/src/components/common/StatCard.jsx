export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'crimson',
  trendLabel,
}) {
  const accentStyles = {
    crimson:
      'from-crimson-600/15 to-crimson-400/5 text-crimson-600 dark:text-crimson-300 ring-crimson-500/25',
    obsidian:
      'from-obsidian-900/15 to-crimson-800/5 text-obsidian-800 dark:text-crimson-200 ring-obsidian-700/25',
    emerald:
      'from-emerald-500/15 to-teal-500/5 text-emerald-600 dark:text-emerald-300 ring-emerald-500/20',
    amber:
      'from-amber-500/15 to-orange-500/5 text-amber-600 dark:text-amber-300 ring-amber-500/20',
    sky:
      'from-rose-500/15 to-crimson-500/5 text-rose-600 dark:text-rose-300 ring-rose-500/20',
  };

  return (
    <div className="glass-card-hover relative overflow-hidden p-5">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br from-crimson-500/12 to-rose-500/5 blur-xl pointer-events-none" />
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ring-1 ${
              accentStyles[accent] || accentStyles.crimson
            }`}
          >
            <Icon className="h-6 w-6" />
          </div>
        )}
      </div>
      {trendLabel && (
        <div className="mt-4 flex items-center gap-1.5 border-t border-rose-100/80 pt-3 text-xs font-medium text-crimson-600 dark:border-rose-900/40 dark:text-crimson-300">
          {trendLabel}
        </div>
      )}
    </div>
  );
}
