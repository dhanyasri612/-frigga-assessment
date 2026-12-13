import { Link } from "react-router-dom";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Lightbulb,
  ThumbsUp,
  Sparkles,
  ChevronDown,
} from "lucide-react";

import Menu from "../ui/Menu";
import { formatCount } from "../../utils/format";

const BTN =
  "inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12.5px] font-semibold transition-colors duration-150";

const IDLE = "text-ink-muted hover:bg-surface-sunken hover:text-ink";
const ACTIVE = "text-brand bg-brand-soft";

const REACTIONS = [
  { id: "insightful", label: "Insightful", icon: Lightbulb },
  { id: "helpful", label: "Helpful", icon: ThumbsUp },
  { id: "inspiring", label: "Inspiring", icon: Sparkles },
];

/**
 * Quiet, unboxed action baseline. Appreciate is a direct toggle; the three
 * additional reactions live in one menu so no API goes unused but nothing
 * crowds the stream.
 */
export default function EngagementBar({
  likesCount = 0,
  commentsCount = 0,
  isLiked = false,
  isSaved = false,
  onLike,
  onReact,
  onSave,
  onToggleComments,
  onShare,
  reactionCount = () => 0,
  hasReacted = () => false,
  ownerMenu = null,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-y-2">
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => onLike?.()}
          aria-pressed={isLiked}
          className={`${BTN} ${isLiked ? ACTIVE : IDLE}`}
          title="Appreciate"
        >
          <Heart size={16} fill={isLiked ? "currentColor" : "none"} aria-hidden="true" />
          <span>{formatCount(likesCount)}</span>
          <span className="sr-only">appreciations</span>
        </button>

        {onReact && (
          <Menu
            align="start"
            width="min-w-[12rem]"
            label="More reactions"
            items={REACTIONS.map(({ id, label, icon: Icon }) => ({
              id,
              label,
              icon: Icon,
              count: reactionCount(id),
              selected: hasReacted(id),
              onSelect: () => onReact(id),
            }))}
            trigger={
              <button
                type="button"
                aria-label="More reactions"
                className="inline-flex h-8 w-6 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-surface-sunken hover:text-ink"
              >
                <ChevronDown size={13} aria-hidden="true" />
              </button>
            }
          />
        )}

        {onToggleComments && (
          <button type="button" onClick={() => onToggleComments()} className={`${BTN} ${IDLE}`}>
            <MessageCircle size={16} aria-hidden="true" />
            <span>{formatCount(commentsCount)}</span>
            <span className="sr-only">comments</span>
          </button>
        )}

        {onSave && (
          <button
            type="button"
            onClick={() => onSave()}
            aria-pressed={isSaved}
            className={`${BTN} ${isSaved ? ACTIVE : IDLE}`}
            title={isSaved ? "Saved to library" : "Save to library"}
          >
            <Bookmark size={16} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" />
            <span className="hidden sm:inline">{isSaved ? "Saved" : "Save"}</span>
          </button>
        )}

        {onShare && (
          <button type="button" onClick={onShare} className={`${BTN} ${IDLE}`} title="Share">
            <Share2 size={16} aria-hidden="true" />
            <span className="sr-only">Share</span>
          </button>
        )}
      </div>

      {ownerMenu}
    </div>
  );
}

export function AuthorLine({ author, meta, avatar: Avatar }) {
  const authorId = author?._id || author?.id;
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {Avatar && (
        <Link to={authorId ? `/profile/${authorId}` : "/feed"} className="shrink-0">
          <Avatar src={author?.profile?.avatar} name={author?.name} size="sm" />
        </Link>
      )}
      <div className="min-w-0 text-[12.5px] leading-tight">
        <Link
          to={authorId ? `/profile/${authorId}` : "/feed"}
          className="block truncate font-semibold text-ink transition-colors hover:text-brand"
        >
          {author?.name || "ConnectMinds member"}
        </Link>
        <p className="truncate text-ink-muted">{meta}</p>
      </div>
    </div>
  );
}
