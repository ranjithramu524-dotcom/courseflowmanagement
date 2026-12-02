export default function LoadingSpinner({ label = 'Loading records...', fullPage = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border-4 border-crimson-200 dark:border-obsidian-700" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-crimson-600 border-r-crimson-400" />
        <div className="absolute inset-2.5 animate-pulse rounded-full bg-crimson-500/20" />
      </div>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );

  if (fullPage) {
    return (
      <div className="glass-card flex min-h-[340px] items-center justify-center">
        {content}
      </div>
    );
  }
  return content;
}
