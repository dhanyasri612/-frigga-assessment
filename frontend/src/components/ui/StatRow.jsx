/**
 * Typographic figures row — no boxes around each value.
 */
export default function StatRow({ items = [], className = "" }) {
  if (!items.length) return null;

  return (
    <div
      className={`grid grid-cols-2 gap-y-5 border-y border-line py-5 sm:flex sm:items-center sm:gap-0 sm:divide-x sm:divide-line ${className}`}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0 sm:flex-1 sm:px-5 sm:first:pl-0 sm:last:pr-0">
          <p className="font-display text-[22px] font-extrabold leading-none text-ink">
            {item.value}
          </p>
          <p className="mt-1.5 truncate text-[12px] font-medium text-ink-muted">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
