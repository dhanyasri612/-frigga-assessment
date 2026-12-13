import { useState } from "react";
import {
  Heart,
  MessageCircle,
  Edit2,
  Trash2,
  Loader2,
  Send,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import toast from "react-hot-toast";
import { replyToComment, getCommentReplies, toggleCommentLike } from "../../services/commentService";
import Avatar from "../common/Avatar";
import { formatRelativeTime } from "../../utils/format";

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
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replies, setReplies] = useState([]);
  const [repliesOpen, setRepliesOpen] = useState(false);
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [repliesLoaded, setRepliesLoaded] = useState(false);
  const [likePending, setLikePending] = useState(false);

  const authorId = typeof comment.author === "string" ? comment.author : comment.author?._id;
  const currentUserId = currentUser?._id ?? currentUser?.id;
  const isMyComment = authorId && currentUserId && String(authorId) === String(currentUserId);

  const likesArr = Array.isArray(comment.likes) ? comment.likes : [];
  const likeCount = comment.likesCount ?? likesArr.length;
  const isLiked = likesArr.some((like) => {
    const id = typeof like === "string" ? like : like?._id?.toString();
    return id === String(currentUserId);
  });

  const replyCount = comment.replyCount ?? comment.replies?.length ?? 0;
  const authorName = comment.author?.name || "Member";

  const handleLike = async () => {
    if (likePending) return;
    setLikePending(true);
    try {
      const res = await toggleCommentLike(comment._id);
      if (onCommentLike) onCommentLike(comment._id, res.data ?? res);
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to like comment.");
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
      // The API returns { comments, pagination }.
      setReplies(res.data?.replies || res.data?.comments || []);
      setRepliesLoaded(true);
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to load replies.");
      setRepliesOpen(false);
    } finally {
      setRepliesLoading(false);
    }
  };

  const handleSubmitReply = async (event) => {
    event.preventDefault();
    const text = replyText.trim();
    if (!text) {
      toast.error("Reply cannot be empty.");
      return;
    }
    if (text.length > 1000) {
      toast.error("Reply cannot exceed 1,000 characters.");
      return;
    }
    setSubmittingReply(true);
    try {
      const res = await replyToComment(postId, comment._id, text);
      const newReply = res.data?.comment || res.data || res;
      setReplies((previous) => [...previous, newReply]);
      setRepliesLoaded(true);
      setRepliesOpen(true);
      setReplyText("");
      setShowReplyBox(false);
      if (onCommentReply) onCommentReply(comment._id);
      toast.success("Reply added!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to add reply.");
    } finally {
      setSubmittingReply(false);
    }
  };

  return (
    <div className={depth > 0 ? "ml-5 border-l border-line pl-4 sm:ml-6" : ""}>
      <div className="flex gap-3 py-3.5">
        <Avatar src={comment.author?.profile?.avatar} name={authorName} size="sm" />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              <span className="truncate text-[13px] font-semibold text-ink">{authorName}</span>
              <span className="text-[11.5px] text-ink-faint">
                {formatRelativeTime(comment.createdAt)}
              </span>
            </div>

            {isMyComment && (
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => onCommentEdit?.(comment)}
                  title="Edit comment"
                  aria-label="Edit comment"
                  className="rounded-md p-1.5 text-ink-faint transition-colors hover:bg-surface-sunken hover:text-ink"
                >
                  <Edit2 size={13} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onCommentDelete?.(postId, comment._id)}
                  title="Delete comment"
                  aria-label="Delete comment"
                  className="rounded-md p-1.5 text-ink-faint transition-colors hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <p className="mt-1 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-ink-soft">
            {comment.content}
          </p>

          <div className="mt-1.5 flex items-center gap-1">
            <button
              type="button"
              onClick={handleLike}
              disabled={likePending}
              className={[
                "inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-medium transition-colors",
                isLiked ? "text-brand" : "text-ink-muted hover:bg-surface-sunken hover:text-ink",
              ].join(" ")}
              aria-pressed={isLiked}
            >
              <Heart size={12} fill={isLiked ? "currentColor" : "none"} aria-hidden="true" />
              <span>{likeCount}</span>
            </button>

            {depth === 0 && (
              <button
                type="button"
                onClick={() => setShowReplyBox((value) => !value)}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-medium text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink"
              >
                <MessageCircle size={12} aria-hidden="true" />
                Reply
              </button>
            )}

            {depth === 0 && replyCount > 0 && (
              <button
                type="button"
                onClick={handleToggleReplies}
                disabled={repliesLoading}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-semibold text-brand transition-opacity hover:opacity-80"
              >
                {repliesLoading ? (
                  <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                ) : repliesOpen ? (
                  <ChevronUp size={12} aria-hidden="true" />
                ) : (
                  <ChevronDown size={12} aria-hidden="true" />
                )}
                {repliesOpen ? "Hide replies" : `Show ${replyCount} ${replyCount === 1 ? "reply" : "replies"}`}
              </button>
            )}
          </div>

          {showReplyBox && (
            <form onSubmit={handleSubmitReply} className="mt-2.5 flex gap-2">
              <Avatar src={currentUser?.profile?.avatar} name={currentUser?.name} size="xs" />
              <div className="min-w-0 flex-1">
                <textarea
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  placeholder={`Reply to ${authorName}…`}
                  maxLength={1000}
                  rows={2}
                  className="w-full resize-none rounded-md border border-line bg-surface-muted px-3 py-2 text-[13px] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-ink-faint focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15"
                />
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-[11px] text-ink-faint">{replyText.length}/1000</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowReplyBox(false);
                        setReplyText("");
                      }}
                      className="rounded-md px-2 py-1 text-[12px] font-medium text-ink-muted transition-colors hover:text-ink"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingReply || !replyText.trim()}
                      className="inline-flex items-center gap-1.5 rounded-md bg-brand px-2.5 py-1 text-[12px] font-semibold text-ink-inverse transition-colors hover:bg-brand-strong disabled:pointer-events-none disabled:opacity-50"
                    >
                      {submittingReply ? (
                        <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Send size={11} aria-hidden="true" />
                      )}
                      Reply
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {repliesOpen && (
            <div className="mt-1">
              {replies.length === 0 && !repliesLoading && (
                <p className="py-2 text-[12px] text-ink-faint">No replies yet.</p>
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
    return <p className="py-5 text-[13px] text-ink-muted">No comments yet. Start the conversation!</p>;
  }

  return (
    <div className="divide-y divide-line">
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
