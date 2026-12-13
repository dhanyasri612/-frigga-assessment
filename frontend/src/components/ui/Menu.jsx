import { cloneElement, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

/**
 * Anchored popover menu.
 *
 * `trigger` is a single element; Menu clones it to wire ref, click, and ARIA
 * state so focus can be returned on close.
 */
export default function Menu({
  trigger,
  items = [],
  align = "end",
  width = "min-w-[13rem]",
  label = "Menu",
  footer,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointer = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        rootRef.current?.querySelector("[data-menu-trigger]")?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) panelRef.current?.querySelector("[data-menu-item]")?.focus();
  }, [open]);

  const clonedTrigger = cloneElement(trigger, {
    "data-menu-trigger": true,
    "aria-haspopup": "menu",
    "aria-expanded": open,
    onClick: (event) => {
      trigger?.props?.onClick?.(event);
      setOpen((value) => !value);
    },
  });

  return (
    <div className="relative" ref={rootRef}>
      {clonedTrigger}

      {open && (
        <div
          ref={panelRef}
          role="menu"
          aria-label={label}
          className={[
            "absolute top-full z-50 mt-2 max-w-[calc(100vw-2rem)] overflow-hidden",
            "rounded-lg border border-line bg-surface p-1 shadow-pop",
            align === "end" ? "right-0" : "left-0",
            width,
          ].join(" ")}
        >
          {items.map((item, index) => {
            if (item.separator) {
              return <div key={`sep-${index}`} className="my-1 border-t border-line" />;
            }
            if (item.heading) {
              return (
                <p
                  key={`head-${index}`}
                  className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-ink-faint"
                >
                  {item.heading}
                </p>
              );
            }

            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                data-menu-item
                onClick={() => {
                  setOpen(false);
                  item.onSelect?.();
                }}
                className={[
                  "flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-[13px] font-medium",
                  "transition-colors duration-150",
                  item.destructive
                    ? "text-danger hover:bg-danger-soft"
                    : item.selected
                      ? "bg-brand-soft text-ink"
                      : "text-ink-soft hover:bg-surface-muted hover:text-ink",
                ].join(" ")}
              >
                {Icon && (
                  <Icon
                    size={15}
                    className={item.destructive ? "text-danger" : "text-ink-muted"}
                    aria-hidden="true"
                  />
                )}
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {typeof item.count === "number" && (
                  <span className="shrink-0 text-[12px] font-semibold text-ink-faint">
                    {item.count}
                  </span>
                )}
                {item.selected && (
                  <Check size={14} className="shrink-0 text-brand" aria-hidden="true" />
                )}
              </button>
            );
          })}

          {footer && <div className="mt-1 border-t border-line pt-1">{footer}</div>}
        </div>
      )}
    </div>
  );
}
