const TONES = {
  raised: "bg-surface border border-line rounded-lg shadow-hairline",
  flat: "bg-surface border border-line rounded-lg",
  sunken: "bg-surface-muted border border-line rounded-lg",
  bare: "",
};

/**
 * Containment for things a reader focuses on as a unit: the editor column, the
 * resource manifest, the discussion composer, detail panels. Never used for
 * list rows — those separate with space and rules instead.
 */
export default function Surface({
  as: Tag = "div",
  tone = "raised",
  padded = true,
  className = "",
  children,
  ...rest
}) {
  return (
    <Tag
      className={[
        TONES[tone] || TONES.raised,
        padded ? "p-4 sm:p-5" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </Tag>
  );
}
