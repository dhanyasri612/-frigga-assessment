import { forwardRef } from "react";

const inputClasses = [
  "w-full rounded-md border border-line bg-surface-muted px-3 text-[14px] text-ink",
  "placeholder:text-ink-faint outline-none",
  "transition-[border-color,background-color,box-shadow] duration-150",
  "focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15",
  "disabled:cursor-not-allowed disabled:opacity-60",
].join(" ");

const HEIGHTS = { md: "h-10", lg: "h-11" };

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required = false,
  counter,
  action,
  children,
  className = "",
}) {
  // Deterministic id so inputs can point aria-describedby at this text.
  const messageId = htmlFor ? `${htmlFor}-message` : undefined;
  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || action) && (
        <div className="flex items-baseline justify-between gap-3">
          {label && (
            <label
              htmlFor={htmlFor}
              className="text-[12.5px] font-semibold text-ink-soft"
            >
              {label}
              {required && <span className="ml-0.5 text-danger">*</span>}
            </label>
          )}
          {action}
          {counter && !action && (
            <span className="text-[11.5px] font-medium text-ink-faint">{counter}</span>
          )}
        </div>
      )}
      {children}
      {error ? (
        <p id={messageId} role="alert" className="text-[12px] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-[12px] leading-relaxed text-ink-faint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const TextInput = forwardRef(function TextInput(
  { size = "md", className = "", ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      className={`${inputClasses} ${HEIGHTS[size] || HEIGHTS.md} ${className}`.trim()}
      {...rest}
    />
  );
});

export const TextArea = forwardRef(function TextArea({ className = "", rows = 4, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={`${inputClasses} resize-y py-2.5 leading-relaxed ${className}`.trim()}
      {...rest}
    />
  );
});

export const SelectInput = forwardRef(function SelectInput(
  { size = "md", className = "", children, ...rest },
  ref,
) {
  return (
    <select
      ref={ref}
      className={`${inputClasses} ${HEIGHTS[size] || HEIGHTS.md} cursor-pointer pr-8 ${className}`.trim()}
      {...rest}
    >
      {children}
    </select>
  );
});
