import { useState } from 'react';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  MoreHorizontal,
  Edit2,
  Trash2,
  GitBranch,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';

// ── Badge config ─────────────────────────────────────────────────────────────

const TYPE_BADGE = {
  thought:    'bg-blue-100 text-blue-700',
  note:       'bg-emerald-100 text-emerald-700',
  quiz:       'bg-violet-100 text-violet-700',
  project:    'bg-orange-100 text-orange-600',
  tutorial:   'bg-cyan-100 text-cyan-700',
  motivation: 'bg-rose-100 text-rose-600',
};

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-cyan-100 text-cyan-800',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name = 'U') {
  return (name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

function avatarColor(name = '') {
  return AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];
}

function formatRelative(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

function capitalize(str = '') {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function getHeadline(author) {
  const bio = author?.profile?.bio || '';
  if (!bio) return 'ConnectMinds Member';
  const firstLine = bio.split('\n')[0].trim();
  return firstLine || 'ConnectMinds Member';
}

// ── Type-specific preview ────────────────────────────────────────────────────

function TypePreview({ post }) {
  const { postType, typeData } = post;
  if (!typeData) return null;

  if (postType === 'quiz') {
    const count = typeData.questions?.length || 0;
    const diff = typeData.difficulty ? capitalize(typeData.difficulty) : '';
    return (
      <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700">
        {count} question{count !== 1 ? 's' : ''}
        {diff && <span className="text-violet-400">·</span>}
        {diff && <span>{diff}</span>}
      </div>
    );
  }

  if (postType === 'project') {
    const tech = Array.isArray(typeData.techStack) ? typeData.techStack : [];
    return (
      <div className="mt-3 space-y-2">
        {tech.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tech.map((t) => (
              <span key={t} className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-600">
                {t}
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-3">
          {typeData.githubUrl && (
            <a
              href={typeData.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-600 transition"
            >
                <GitBranch size={13} />
              GitHub
            </a>
          )}
          {typeData.liveUrl && (
            <a
              href={typeData.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-600 transition"
            >
              <ExternalLink size={13} />
              Live Demo
            </a>
          )}
        </div>
      </div>
    );
  }

  if (postType === 'tutorial' && typeData.title) {
    return (
      <div className="mt-3 rounded-lg bg-cyan-50 px-3 py-1.5 text-xs font-medium text-cyan-700">
        {typeData.title}
      </div>
    );
  }

  if (postType === 'note' && typeData.subject) {
    return (
      <div className="mt-3 inline-flex rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
        {typeData.subject}
      </div>
    );
  }

  return null;
}

// ── Main component ────────────────────────────────────────────────────────────

export default function PostCard({
  post,
  currentUser,
  onLike,
  onSave,
  onDelete,
  onEdit,
  onToggleComments,
  isLiked,
  isSaved,
}) {
  const [expanded, setExpanded] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const authorId = post.author?._id ?? post.author?.id;
  const userId = currentUser?._id ?? currentUser?.id;
  const isAuthor = authorId && userId && String(authorId) === String(userId);

  const content = post.content || '';
  const isLong = content.length > 200;
  const displayContent = isLong && !expanded ? content.slice(0, 200) + '…' : content;

  const badgeClass = TYPE_BADGE[post.postType] || 'bg-slate-100 text-slate-600';
  const likesCount = post.likesCount ?? post.likes?.length ?? 0;
  const commentsCount = post.commentsCount || 0;

  const handleShare = async () => {
    const url = `${window.location.origin}/post/${post._id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard!');
    } catch {
      toast.error('Unable to copy link.');
    }
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {post.author?.profile?.avatar ? (
            <img
              src={post.author.profile.avatar}
              alt={post.author.name}
              className="h-11 w-11 rounded-full object-cover shrink-0"
            />
          ) : (
            <div
              className={`h-11 w-11 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${avatarColor(post.author?.name)}`}
            >
              {getInitials(post.author?.name)}
            </div>
          )}
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">{post.author?.name || 'ConnectMinds Member'}</p>
            <p className="text-xs text-slate-500 truncate">{getHeadline(post.author)}</p>
            <p className="text-xs text-slate-400">{formatRelative(post.createdAt)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Post type badge */}
          {post.postType && (
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
              {capitalize(post.postType)}
            </span>
          )}

          {/* Author actions dropdown */}
          {isAuthor && (
            <div className="relative">
              <button
                onClick={(e) => { e.stopPropagation(); setDropdownOpen((v) => !v); }}
                className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <MoreHorizontal size={18} />
              </button>
              {dropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-1 w-36 rounded-xl border border-slate-200 bg-white shadow-lg py-1 z-20">
                    <button
                      onClick={() => { setDropdownOpen(false); onEdit?.(post); }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                    >
                      <Edit2 size={14} />
                      Edit
                    </button>
                    <button
                      onClick={() => { setDropdownOpen(false); onDelete?.(post._id); }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 transition"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="mt-4">
        <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
          {displayContent}
        </p>
        {isLong && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="mt-1 text-xs font-semibold text-blue-600 hover:text-blue-700 transition"
          >
            {expanded ? 'See less' : 'See more'}
          </button>
        )}
      </div>

      {/* Type-specific preview */}
      <TypePreview post={post} />

      {/* Tags */}
      {post.tags?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Action bar */}
      <div className="mt-4 flex items-center gap-1 border-t border-slate-100 pt-4">
        {/* Like */}
        <button
          onClick={() => onLike?.(post._id)}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
            isLiked ? 'text-rose-600 bg-rose-50' : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
          }`}
        >
          <Heart size={17} fill={isLiked ? 'currentColor' : 'none'} />
          <span>{likesCount}</span>
        </button>

        {/* Comments */}
        <button
          onClick={() => onToggleComments?.(post._id)}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
        >
          <MessageCircle size={17} />
          <span>{commentsCount}</span>
        </button>

        {/* Save */}
        <button
          onClick={() => onSave?.(post._id)}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
            isSaved ? 'text-blue-600 bg-blue-50' : 'text-slate-500 hover:text-blue-600 hover:bg-blue-50'
          }`}
        >
          <Bookmark size={17} fill={isSaved ? 'currentColor' : 'none'} />
        </button>

        {/* Share */}
        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition"
        >
          <Share2 size={17} />
        </button>
      </div>
    </article>
  );
}
