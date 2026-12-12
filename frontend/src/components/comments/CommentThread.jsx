import { useState } from 'react';
import { Heart, MessageCircle, Edit2, Trash2, Loader2, Send, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { replyToComment, getCommentReplies, toggleCommentLike } from '../../services/commentService';

// ── Helpers ───────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-cyan-100 text-cyan-800',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
];

function avatarColor(name = '') {
  return AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];
}

function getInitials(name = 'U') {
  return (name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function CommentAvatar({ src, name, small = false }) {
  const cls = small ? 'h-7 w-7 text-xs' : 'h-9 w-9 text-xs';
  if (src) {
    return <img src={src} alt={name} className={`${cls} rounded-full object-cover shrink-0`} />;
  }
  return (
    <div className={`${cls} rounded-full flex items-center justify-center font-bold shrink-0 ${avatarColor(name)}`}>
      {getInitials(name)}
    </div>
  );
}

// ── Single comment row ────────────────────────────────────────────────────────

function CommentItem({
  comment,
  currentUser,
  postId,
  onCommentLike,
  onCommentReply,
  onCommentDelete,
  onCommentEdit,
  depth = 0,
}) {
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replies, setReplies] = useState([]);
  const [repliesOpen, setRepliesOpen] = useState(false);
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [repliesLoaded, setRepliesLoaded] = useState(false);
  const [likePending, setLikePending] = useState(false);

  const authorId =
    typeof comment.author === 'string' ? comment.author : comment.author?._id;
  const currentUserId = currentUser?._id ?? currentUser?.id;
  const isMyComment =
    authorId && currentUserId && String(authorId) === String(currentUserId);

  const likesArr = Array.isArray(comment.likes) ? comment.likes : [];
  const likeCount = comment.likesCount ?? likesArr.length;
  const isLiked = likesArr.some((l) => {
    const id = typeof l === 'string' ? l : l?._id?.toString();
    return id === String(currentUserId);
  });

  const replyCount = comment.replyCount ?? comment.replies?.length ?? 0;
  const authorName = comment.author?.name || 'Member';

  const handleLike = async () => {
    if (likePending) return;
    setLikePending(true);
    try {
      const res = await toggleCommentLike(comment._id);
      if (onCommentLike) onCommentLike(comment._id, res.data ?? res);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to like comment.');
    } finally {
      setLikePending(false);
    }
  };

  const handleToggleReplies = async () => {
    if (repliesOpen) {
      setRepliesOpen(false);
      return;
    }
    setRepliesOpen(true);
    if (repliesLoaded) return;
    setRepliesLoading(true);
    try {
      const res = await getCommentReplies(comment._id, 1, 20);
      setReplies(res.data?.replies || res.data || []);
      setRepliesLoaded(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to load replies.');
      setRepliesOpen(false);
    } finally {
      setRepliesLoading(false);
    }
  };

  const handleSubmitReply = async (e) => {
    e.preventDefault();
    const text = replyText.trim();
    if (!text) { toast.error('Reply cannot be empty.'); return; }
    if (text.length > 1000) { toast.error('Reply cannot exceed 1,000 characters.'); return; }
    setSubmittingReply(true);
    try {
      const res = await replyToComment(postId, comment._id, text);
      const newReply = res.data?.comment || res.data || res;
      setReplies((prev) => [...prev, newReply]);
      setRepliesLoaded(true);
      setRepliesOpen(true);
      setReplyText('');
      setShowReplyBox(false);
      if (onCommentReply) onCommentReply(comment._id);
      toast.success('Reply added!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add reply.');
    } finally {
      setSubmittingReply(false);
    }
  };

  return (
    <div className={depth > 0 ? 'border-l-2 border-blue-100 ml-6 pl-4' : ''}>
      <div className="flex gap-3 py-3">
        <CommentAvatar src={comment.author?.profile?.avatar} name={authorName} />
        <div className="min-w-0 flex-1">
          {/* Header row */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-sm font-semibold text-slate-800">{authorName}</span>
              <span className="ml-2 text-xs text-slate-400">{formatDate(comment.createdAt)}</span>
            </div>
            {isMyComment && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => onCommentEdit?.(comment)}
                  title="Edit comment"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  onClick={() => onCommentDelete?.(postId, comment._id)}
                  title="Delete comment"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}
          </div>

          {/* Content */}
          <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
            {comment.content}
          </p>

          {/* Action row */}
          <div className="mt-2 flex items-center gap-3">
            {/* Like */}
            <button
              onClick={handleLike}
              disabled={likePending}
              className={`flex items-center gap-1 text-xs font-medium transition rounded-md px-2 py-1 ${
                isLiked
                  ? 'text-rose-600 bg-rose-50'
                  : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
              } disabled:opacity-50`}
            >
              <Heart size={13} fill={isLiked ? 'currentColor' : 'none'} />
              <span>{likeCount}</span>
            </button>

            {/* Reply — only show at depth 0 */}
            {depth === 0 && (
              <button
                onClick={() => setShowReplyBox((v) => !v)}
                className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 transition rounded-md px-2 py-1 hover:bg-blue-50"
              >
                <MessageCircle size={13} />
                Reply
              </button>
            )}

            {/* Show replies toggle */}
            {depth === 0 && replyCount > 0 && (
              <button
                onClick={handleToggleReplies}
                disabled={repliesLoading}
                className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 transition"
              >
                {repliesLoading ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : repliesOpen ? (
                  <ChevronUp size={13} />
                ) : (
                  <ChevronDown size={13} />
                )}
                {repliesOpen ? 'Hide replies' : `Show ${replyCount} repl${replyCount === 1 ? 'y' : 'ies'}`}
              </button>
            )}
          </div>

          {/* Inline reply box */}
          {showReplyBox && (
            <form onSubmit={handleSubmitReply} className="mt-3 flex gap-2">
              <CommentAvatar
                src={currentUser?.profile?.avatar}
                name={currentUser?.name}
                small
              />
              <div className="flex-1">
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Reply to ${authorName}…`}
                  maxLength={1000}
                  rows={2}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-xs text-slate-400">{replyText.length}/1000</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setShowReplyBox(false); setReplyText(''); }}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingReply || !replyText.trim()}
                      className="flex items-center gap-1.5 rounded-lg bg-[#386BFF] px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      {submittingReply ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                      Reply
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* Nested replies */}
          {repliesOpen && (
            <div className="mt-2">
              {replies.length === 0 && !repliesLoading && (
                <p className="text-xs text-slate-400 pl-2">No replies yet.</p>
              )}
              {replies.map((reply) => (
                <CommentItem
                  key={reply._id}
                  comment={reply}
                  currentUser={currentUser}
                  postId={postId}
                  onCommentLike={onCommentLike}
                  onCommentReply={onCommentReply}
                  onCommentDelete={onCommentDelete}
                  onCommentEdit={onCommentEdit}
                  depth={depth + 1}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── CommentThread (exported) ──────────────────────────────────────────────────

export default function CommentThread({
  comments,
  currentUser,
  postId,
  onCommentLike,
  onCommentReply,
  onCommentDelete,
  onCommentEdit,
}) {
  if (!Array.isArray(comments) || comments.length === 0) {
    return (
      <p className="py-4 text-center text-sm text-slate-400">
        No comments yet. Start the conversation!
      </p>
    );
  }

  return (
    <div className="divide-y divide-slate-100">
      {comments.map((comment) => (
        <CommentItem
          key={comment._id}
          comment={comment}
          currentUser={currentUser}
          postId={postId}
          onCommentLike={onCommentLike}
          onCommentReply={onCommentReply}
          onCommentDelete={onCommentDelete}
          onCommentEdit={onCommentEdit}
          depth={0}
        />
      ))}
    </div>
  );
}
