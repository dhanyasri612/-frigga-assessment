/**
 * Shared formatting helpers.
 *
 * These were previously duplicated inside PostCard, ResourceAttachmentCard,
 * CommentThread and CompetitionDetail. Every helper returns an empty string when
 * the input is missing so pages never print "undefined" or "Invalid Date".
 */

export function formatRelativeTime(value) {
  if (!value) return "";
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return "";

  const diff = Date.now() - timestamp;
  if (diff < 0) return "just now";

  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Renders only what exists: a range needs both ends, a single end degrades to
 * "Starts …" or "Ends …".
 */
export function formatDateRange(start, end) {
  const from = formatDate(start);
  const to = formatDate(end);
  if (from && to) return `${from} — ${to}`;
  if (from) return `Starts ${from}`;
  if (to) return `Ends ${to}`;
  return "";
}

export function formatClock(totalSeconds = 0) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatBytes(bytes = 0) {
  const size = Number(bytes) || 0;
  if (size <= 0) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatCount(value = 0) {
  const count = Number(value) || 0;
  if (count < 10000) return String(count);
  return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k`;
}

export function getDomain(url = "") {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function getYouTubeId(url = "") {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
  );
  return match ? match[1] : null;
}

/**
 * Short human label for an attachment's format, used in resource rows.
 */
export function formatAttachmentType(attachment = {}) {
  const kind = attachment.kind || "other";
  const ext = (attachment.fileExt || "").replace(".", "").toUpperCase();

  if (kind === "code") return (attachment.language || "CODE").toUpperCase();
  if (kind === "github") return "Repository";
  if (kind === "link") return "Web link";
  if (kind === "video") return "Video";
  if (kind === "folder") return "Folder";
  if (kind === "image") return ext || "Image";
  if (kind === "dsa") return "DSA solution";
  if (ext) return ext;
  return "File";
}

export function truncateMiddle(value = "", head = 28, tail = 12) {
  if (!value) return "";
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}
