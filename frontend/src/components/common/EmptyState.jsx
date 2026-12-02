import { UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function EmptyState({
  title = 'No student records found',
  description = 'Get started by registering your first student or adjusting your active search filters.',
  actionLabel = 'Register New Student',
  actionTo = '/register',
  onResetFilters,
}) {
  return (
    <div className="glass-card flex flex-col items-center justify-center px-6 py-14 text-center">
      {/* Custom SVG Illustration */}
      <div className="mb-5 flex h-28 w-28 items-center justify-center rounded-3xl bg-gradient-to-br from-obsidian-900/5 via-crimson-500/10 to-crimson-600/15 ring-1 ring-crimson-500/20 dark:from-crimson-500/15 dark:to-obsidian-800">
        <svg
          viewBox="0 0 120 120"
          className="h-20 w-20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect x="18" y="24" width="84" height="72" rx="14" className="fill-white dark:fill-obsidian-900" stroke="#C8102E" strokeWidth="2.5" strokeDasharray="5 4" />
          <circle cx="60" cy="49" r="13" fill="#C8102E" fillOpacity="0.16" stroke="#C8102E" strokeWidth="2.5" />
          <path d="M38 82C38 71.5066 47.8497 63 60 63C72.1503 63 82 71.5066 82 82" stroke="#C8102E" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="94" cy="28" r="10" fill="#9F0E26" />
          <path d="M90 28H98M94 24V32" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>

      <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
        {description}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onResetFilters && (
          <button type="button" onClick={onResetFilters} className="btn-secondary">
            Clear All Filters
          </button>
        )}
        {actionTo && (
          <Link to={actionTo} className="btn-primary">
            <UserPlus className="h-4 w-4" />
            {actionLabel}
          </Link>
        )}
      </div>
    </div>
  );
}
