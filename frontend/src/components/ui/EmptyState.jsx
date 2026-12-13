/**
 * Compact, unboxed empty state. One relevant action, never an illustration.
 */
export default function EmptyState({ icon: Icon, title, description, action, className = "" }) {
  return (
    <div className={`flex flex-col items-start gap-2 py-10 ${className}`}>
      {Icon && (
        <span className="mb-1 flex h-9 w-9 items-center justify-center rounded-md bg-surface-sunken text-ink-muted">
          <Icon size={18} aria-hidden="true" />
        </span>
      )}
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      {description && (
        <p className="max-w-[48ch] text-[13.5px] leading-relaxed text-ink-muted">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
