import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const STYLES = {
  success: {
    icon: CheckCircle2,
    ring: 'border-emerald-500/30 bg-white/95 dark:bg-obsidian-800/95',
    badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  error: {
    icon: AlertCircle,
    ring: 'border-crimson-500/40 bg-white/95 dark:bg-obsidian-800/95',
    badge: 'bg-crimson-500/15 text-crimson-600 dark:text-crimson-400',
  },
  warning: {
    icon: AlertTriangle,
    ring: 'border-amber-500/35 bg-white/95 dark:bg-obsidian-800/95',
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  info: {
    icon: Info,
    ring: 'border-crimson-500/35 bg-white/95 dark:bg-obsidian-800/95',
    badge: 'bg-crimson-500/15 text-crimson-600 dark:text-crimson-300',
  },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      {toasts.map((t) => {
        const cfg = STYLES[t.type] || STYLES.info;
        const Icon = cfg.icon;
        return (
          <div
            key={t.id}
            className={`animate-fade-slide-up flex items-start gap-3 rounded-2xl border p-4 shadow-xl backdrop-blur-xl ${cfg.ring}`}
            role="status"
          >
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${cfg.badge}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{t.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {t.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-slate-600 dark:hover:bg-obsidian-700 dark:hover:text-slate-200"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
