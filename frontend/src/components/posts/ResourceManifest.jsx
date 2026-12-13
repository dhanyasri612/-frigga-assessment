import { useState } from "react";
import ResourceAttachmentCard from "./ResourceAttachmentCard";

/**
 * Full-width manifest of attached resources, sitting inside the reading flow.
 * Rows share one rule system — no wrapping card, no thumbnail grid.
 */
export default function ResourceManifest({ attachments = [], variant = "default" }) {
  const [expanded, setExpanded] = useState(false);
  if (!attachments.length) return null;

  const collapsible = variant === "compact";
  const visible = collapsible && !expanded ? attachments.slice(0, 2) : attachments;
  const hiddenCount = attachments.length - visible.length;

  return (
    <div className="mt-4 border-t border-line">
      <p className="pt-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
        {attachments.length} {attachments.length === 1 ? "resource" : "resources"}
      </p>

      <div className="divide-y divide-line">
        {visible.map((attachment, index) => (
          <ResourceAttachmentCard
            key={attachment.id || attachment._id || index}
            attachment={attachment}
          />
        ))}
      </div>

      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-1 rounded-md px-1 py-1 text-[12.5px] font-semibold text-brand transition-opacity hover:opacity-80"
        >
          Show {hiddenCount} more
        </button>
      )}
    </div>
  );
}
