export default function StatusBadge({ status = 'Active' }) {
  const isActive = status === 'Active';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide transition-colors ${
        isActive
          ? 'bg-emerald-500/12 text-emerald-700 ring-1 ring-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300'
          : 'bg-slate-500/12 text-slate-600 ring-1 ring-slate-500/25 dark:bg-slate-400/10 dark:text-slate-300'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
        }`}
      />
      {status}
    </span>
  );
}
