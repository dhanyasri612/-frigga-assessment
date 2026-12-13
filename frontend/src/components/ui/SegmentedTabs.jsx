import { useRef } from "react";

/**
 * Two visual modes:
 *  - underline: navigation-weight switch (page sections, profile tabs)
 *  - segmented: filter-weight switch on a sunken track
 *
 * Scrolls horizontally on narrow screens, never clips a label.
 */
export default function SegmentedTabs({
  items = [],
  value,
  onChange,
  variant = "underline",
  ariaLabel = "Sections",
  className = "",
  size = "md",
}) {
  const listRef = useRef(null);

  const handleKeyDown = (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const index = items.findIndex((item) => item.id === value);
    if (index === -1) return;
    event.preventDefault();
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % items.length
        : (index - 1 + items.length) % items.length;
    onChange(items[next].id);
    const buttons = listRef.current?.querySelectorAll("button");
    buttons?.[next]?.focus();
  };

  const labelSize = size === "sm" ? "text-[12.5px]" : "text-[13.5px]";

  if (variant === "segmented") {
    return (
      <div
        className={`inline-flex max-w-full rounded-md bg-surface-sunken p-1 ${className}`}
        role="tablist"
        aria-label={ariaLabel}
      >
        <div ref={listRef} className="flex max-w-full gap-1 overflow-x-auto cm-scroll-x">
          {items.map((item) => {
            const active = item.id === value;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange(item.id)}
                className={[
                  "shrink-0 rounded-sm px-3 py-1.5 font-semibold transition-colors duration-150",
                  labelSize,
                  active
                    ? "bg-surface text-ink shadow-hairline"
                    : "text-ink-muted hover:text-ink",
                ].join(" ")}
              >
                {item.label}
                {typeof item.count === "number" && (
                  <span className={active ? "ml-1.5 text-ink-faint" : "ml-1.5 text-ink-faint"}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`border-b border-line ${className}`}
      role="tablist"
      aria-label={ariaLabel}
    >
      <div ref={listRef} className="flex gap-5 overflow-x-auto cm-scroll-x sm:gap-7">
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.id)}
              onKeyDown={handleKeyDown}
              className={[
                "relative -mb-px shrink-0 border-b-2 pb-2.5 pt-1 font-semibold transition-colors duration-150",
                labelSize,
                active
                  ? "border-brand text-ink"
                  : "border-transparent text-ink-muted hover:border-line-strong hover:text-ink",
              ].join(" ")}
            >
              {item.label}
              {typeof item.count === "number" && (
                <span className="ml-1.5 font-medium text-ink-faint">{item.count}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
