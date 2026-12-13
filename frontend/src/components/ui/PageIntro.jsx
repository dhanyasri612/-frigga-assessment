import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";

/**
 * Page heading block. Title, one fixed description line and an action slot.
 * No eyebrow labels — the heading says what the page is.
 */
export default function PageIntro({
  title,
  description,
  actions,
  backTo,
  backLabel = "Back",
  meta,
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {backTo && (
          <Link
            to={backTo}
            className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-brand"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            {backLabel}
          </Link>
        )}
        <h1 className="font-display text-[26px] font-extrabold leading-tight text-ink sm:text-[30px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-[62ch] text-[14px] leading-relaxed text-ink-muted">
            {description}
          </p>
        )}
        {meta}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>
      )}
    </header>
  );
}

export function SectionHeader({ title, count, action, className = "" }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${className}`}>
      <h2 className="flex items-baseline gap-2 text-[15px] font-bold text-ink">
        {title}
        {typeof count === "number" && (
          <span className="text-[13px] font-medium text-ink-faint">{count}</span>
        )}
      </h2>
      {action?.to && (
        <Link
          to={action.to}
          className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-brand transition-opacity hover:opacity-80"
        >
          {action.label}
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      )}
      {action && !action.to && (
        <button
          type="button"
          onClick={action.onClick}
          className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-brand transition-opacity hover:opacity-80"
        >
          {action.label}
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
