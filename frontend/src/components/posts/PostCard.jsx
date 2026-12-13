import { useState } from "react";
import { Link } from "react-router-dom";
import { Edit2, Trash2, MoreHorizontal, Globe, Users, Orbit } from "lucide-react";
import toast from "react-hot-toast";

import Avatar from "../common/Avatar";
import Menu from "../ui/Menu";
import Chip from "../ui/Chip";
import ResourceManifest from "./ResourceManifest";
import EngagementBar from "./EngagementBar";
import { formatRelativeTime } from "../../utils/format";

const TITLES = {
  lead: "font-display text-[26px] font-extrabold leading-[1.15] tracking-tight text-ink sm:text-[30px]",
  default: "font-display text-[19px] font-bold leading-snug text-ink sm:text-[20px]",
  compact: "font-display text-[16.5px] font-bold leading-snug text-ink",
};

function VisibilityIcon({ visibility }) {
  if (visibility === "followers") return <Users size={11} aria-hidden="true" />;
  if (visibility === "circle") return <Orbit size={11} aria-hidden="true" />;
  return <Globe size={11} aria-hidden="true" />;
}

/**
 * A contribution.
 *
 * `variant`:
 *  - lead    — the first item on a stream; title outranks everything else
 *  - default — standard stream item
 *  - compact — used inside library, profile and search results
 *
 * The prop contract is unchanged from the original component: every handler is
 * optional and is only rendered when supplied, so the pages that omit
 * onReact / onToggleComments / onEdit keep working exactly as before.
 */
export default function PostCard({
  post,
  currentUser,
  onLike,
  onReact,
  onSave,
  onDelete,
  onEdit,
  onToggleComments,
  isLiked = false,
  isSaved = false,
  variant = "default",
}) {
  const [expanded, setExpanded] = useState(false);

  const author = post.author || {};
  const authorId = author._id || author.id || "";
  const currentUserId = currentUser?._id || currentUser?.id;
  const isOwner = authorId && currentUserId && String(authorId) === String(currentUserId);

  const attachments = Array.isArray(post.attachments) ? post.attachments : [];
  const likesCount = post.likesCount ?? post.likes?.length ?? 0;
  const commentsCount = post.commentsCount ?? 0;
  const contentText = post.content || "";
  const isLongContent = contentText.length > 420;
  const displayedContent = isLongContent && !expanded ? `${contentText.slice(0, 420)}…` : contentText;

  const reactions = post.reactions || {};
  const hasReacted = (key) => {
    const value = reactions[key];
    if (!Array.isArray(value) || !currentUserId) return false;
    return value.some((id) => String(id?._id || id) === String(currentUserId));
  };
  const reactionCount = (key) => {
    const value = reactions[key];
    if (typeof value === "number") return value;
    if (Array.isArray(value)) return value.length;
    return 0;
  };

  const handleShare = () => {
    const shareText = post.title ? `${post.title} — on ConnectMinds` : contentText.slice(0, 100);
    if (navigator.share) {
      navigator.share({ title: "ConnectMinds", text: shareText }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    }
  };

  const visibilityText =
    post.visibility === "circle"
      ? "Shared with a Circle"
      : post.visibility === "followers"
        ? "Shared with followers"
        : "Public";

  const metaParts = [
    author.profile?.bio?.split("\n")[0] ||
      (author.profile?.skills || []).slice(0, 2).join(" · ") ||
      "Contributor",
    post.circle?.name,
    formatRelativeTime(post.createdAt),
  ].filter(Boolean);

  const ownerMenu =
    isOwner && (onEdit || onDelete) ? (
      <Menu
        align="end"
        width="min-w-[10rem]"
        label="Contribution options"
        items={[
          onEdit && {
            id: "edit",
            label: "Edit",
            icon: Edit2,
            onSelect: () => onEdit(post),
          },
          onEdit && onDelete && { id: "sep", separator: true },
          onDelete && {
            id: "delete",
            label: "Delete",
            icon: Trash2,
            destructive: true,
            onSelect: () => onDelete(post._id),
          },
        ].filter(Boolean)}
        trigger={
          <button
            type="button"
            aria-label="Contribution options"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-surface-sunken hover:text-ink"
          >
            <MoreHorizontal size={17} aria-hidden="true" />
          </button>
        }
      />
    ) : null;

  return (
    <article
      id={post._id ? `post-${post._id}` : undefined}
      tabIndex={post._id ? -1 : undefined}
      className={variant === "lead" ? "py-7 sm:py-9" : "py-6 sm:py-7"}
    >
      {post.title && <h2 className={TITLES[variant] || TITLES.default}>{post.title}</h2>}

      {post.description && (
        <p
          className={`mt-2 text-ink-soft ${
            variant === "lead" ? "text-[15.5px] leading-relaxed" : "text-[14px] leading-relaxed"
          } ${variant === "compact" ? "cm-clamp-2" : ""}`}
        >
          {post.description}
        </p>
      )}

      {contentText && (
        <div className="cm-prose mt-2.5 text-ink-soft">
          {displayedContent}
          {isLongContent && (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="ml-1.5 rounded-sm text-[12.5px] font-semibold text-brand transition-opacity hover:opacity-80"
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>
      )}

      <ResourceManifest attachments={attachments} variant={variant === "compact" ? "compact" : "default"} />

      {Array.isArray(post.tags) && post.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {post.tags.slice(0, 6).map((tag) => (
            <Chip key={tag} to={`/discover?q=${encodeURIComponent(tag)}`} tone="quiet" size="sm">
              {tag}
            </Chip>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link to={authorId ? `/profile/${authorId}` : "/feed"} className="shrink-0">
            <Avatar src={author.profile?.avatar} name={author.name} size="sm" />
          </Link>
          <div className="min-w-0 text-[12.5px] leading-tight">
            <Link
              to={authorId ? `/profile/${authorId}` : "/feed"}
              className="block truncate font-semibold text-ink transition-colors hover:text-brand"
            >
              {author.name || "ConnectMinds member"}
            </Link>
            <p className="flex items-center gap-1.5 text-ink-muted">
              <span className="truncate">{metaParts.join(" · ")}</span>
              <span className="inline-flex shrink-0 items-center" title={visibilityText}>
                <VisibilityIcon visibility={post.visibility} />
                <span className="sr-only">{visibilityText}</span>
              </span>
            </p>
          </div>
        </div>

        <EngagementBar
          ownerMenu={ownerMenu}
          likesCount={likesCount}
          commentsCount={commentsCount}
          isLiked={isLiked}
          isSaved={isSaved}
          onLike={onLike ? () => onLike(post._id) : undefined}
          onReact={onReact ? (type) => onReact(post._id, type) : undefined}
          onSave={onSave ? () => onSave(post._id) : undefined}
          onToggleComments={onToggleComments ? () => onToggleComments(post._id) : undefined}
          onShare={handleShare}
          reactionCount={reactionCount}
          hasReacted={hasReacted}
        />
      </div>
    </article>
  );
}
