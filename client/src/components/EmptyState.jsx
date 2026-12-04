export default function EmptyState({ title = 'No items found', description = 'There is nothing to display here yet.', action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <svg className="w-24 h-24 mb-4 text-indigo-200 dark:text-indigo-900/60" viewBox="0 0 96 96" fill="none">
        <circle cx="48" cy="48" r="40" fill="currentColor" />
        <rect x="28" y="30" width="40" height="36" rx="6" fill="var(--bg-surface)" stroke="var(--primary-500)" strokeWidth="2.5" />
        <path d="M36 42h24M36 50h16" stroke="var(--primary-500)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <h3 className="text-base font-semibold text-[var(--text-strong)]">{title}</h3>
      <p className="text-sm text-[var(--text-muted)] mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
