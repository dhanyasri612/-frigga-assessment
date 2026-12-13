import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary:
    "bg-brand text-ink-inverse border border-transparent hover:bg-brand-strong active:bg-brand-strong",
  secondary:
    "bg-surface text-ink border border-line-strong hover:border-ink-muted hover:bg-surface",
  quiet:
    "bg-transparent text-ink-muted border border-transparent hover:bg-surface-sunken hover:text-ink",
  ghost:
    "bg-transparent text-brand border border-transparent hover:bg-brand-soft",
  danger:
    "bg-danger text-ink-inverse border border-transparent hover:bg-danger/90",
  dangerQuiet:
    "bg-transparent text-danger border border-transparent hover:bg-danger-soft",
};

const SIZES = {
  sm: "h-9 px-3 text-[13px] gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
};

function buttonClasses({ variant = "secondary", size = "md", fullWidth = false } = {}) {
  return [
    "inline-flex items-center justify-center rounded-md font-semibold whitespace-nowrap",
    "transition-[color,background-color,border-color,opacity] duration-150",
    "disabled:opacity-50 disabled:pointer-events-none",
    VARIANTS[variant] || VARIANTS.secondary,
    SIZES[size] || SIZES.md,
    fullWidth ? "w-full" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export default function Button({
  children,
  variant = "secondary",
  size = "md",
  fullWidth = false,
  loading = false,
  icon: Icon,
  to,
  href,
  type = "button",
  className = "",
  disabled,
  ...rest
}) {
  const classes = `${buttonClasses({ variant, size, fullWidth })} ${className}`.trim();
  const content = (
    <>
      {loading ? (
        <Loader2 size={size === "sm" ? 14 : 16} className="animate-spin" aria-hidden="true" />
      ) : Icon ? (
        <Icon size={size === "sm" ? 14 : 16} aria-hidden="true" />
      ) : null}
      {children}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} target="_blank" rel="noopener noreferrer" {...rest}>
        {content}
      </a>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}

export function IconButton({
  label,
  icon: Icon,
  size = "md",
  variant = "quiet",
  className = "",
  ...rest
}) {
  const dimension = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const iconSize = size === "sm" ? 15 : 17;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={[
        "inline-flex items-center justify-center rounded-md shrink-0",
        "transition-[color,background-color,border-color] duration-150",
        "disabled:opacity-50 disabled:pointer-events-none",
        dimension,
        VARIANTS[variant] || VARIANTS.quiet,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      <Icon size={iconSize} aria-hidden="true" />
    </button>
  );
}
