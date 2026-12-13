import { Link } from "react-router-dom";
import { X } from "lucide-react";

const TONES = {
  quiet: "bg-surface text-ink-muted border border-line",
  brand: "bg-brand-soft text-brand border border-transparent",
  accent: "bg-accent-soft text-ink-soft border border-transparent",
  neutral: "bg-surface-sunken text-ink-soft border border-transparent",
};

const SIZES = {
  sm: "text-[11.5px] px-2 py-0.5 gap-1",
  md: "text-[12.5px] px-2.5 py-1 gap-1.5",
};

export default function Chip({
  children,
  tone = "quiet",
  size = "sm",
  to,
  onClick,
  onRemove,
  title,
  className = "",
  disabled = false,
}) {
  const classes = [
    "inline-flex max-w-full items-center rounded-sm font-medium",
    "transition-colors duration-150",
    TONES[tone] || TONES.quiet,
    SIZES[size] || SIZES.sm,
    onClick || to ? "hover:border-ink-muted/60" : "",
    disabled ? "opacity-60" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const label = <span className="truncate">{children}</span>;

  const removeButton = onRemove ? (
    <button
      type="button"
      disabled={disabled}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onRemove();
      }}
      aria-label={title ? `Remove ${title}` : "Remove"}
      className="-mr-1 ml-0.5 rounded-full p-0.5 text-current opacity-60 transition-opacity hover:opacity-100 disabled:pointer-events-none"
    >
      <X size={11} aria-hidden="true" />
    </button>
  ) : null;

  if (to) {
    return (
      <Link to={to} className={classes} title={title}>
        {label}
        {removeButton}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={classes}
        title={title}
      >
        {label}
        {removeButton}
      </button>
    );
  }

  return (
    <span className={classes} title={title}>
      {label}
      {removeButton}
    </span>
  );
}
