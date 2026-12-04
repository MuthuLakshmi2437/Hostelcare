import Logo from './Logo';
import { BRAND } from '../config/brand';

export function FullPageLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-page)]">
      <Logo size={56} className="animate-bounce" />
      <p className="mt-4 text-sm font-semibold text-[var(--text-strong)]">{BRAND.appName}</p>
      <p className="text-xs text-[var(--text-muted)] mt-1">Loading...</p>
    </div>
  );
}

export function CardSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="surface-card rounded-xl p-5 animate-pulse">
          <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded mb-3" />
          <div className="h-8 w-16 bg-slate-200 dark:bg-slate-700 rounded" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="surface-card rounded-xl p-5 space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 bg-slate-200 dark:bg-slate-700/60 rounded-lg" />
      ))}
    </div>
  );
}
