import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Loader2,
  MessageCircle,
  Send,
  Edit2,
  Trash2,
  X,
} from 'lucide-react';

import {
  getFeedPostsFiltered,
  togglePostLike,
  updatePost,
  deletePost,
  togglePostSave,
} from '../../services/postService';

import {
  getPostComments,
  createComment,
  deleteComment,
  updateComment,
} from '../../services/commentService';

import useAuthStore from '../../store/authStore';
import PostComposer from '../../components/posts/PostComposer';
import PostCard from '../../components/posts/PostCard';

// ── Filter tabs ───────────────────────────────────────────────────────────────

const FILTER_TABS = [
  { id: '',           label: 'All'        },
  { id: 'thought',    label: 'Thoughts'   },
  { id: 'note',       label: 'Notes'      },
  { id: 'quiz',       label: 'Quizzes'    },
  { id: 'project',    label: 'Projects'   },
  { id: 'tutorial',   label: 'Tutorials'  },
  { id: 'motivation', label: 'Motivation' },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name = 'U') {
  return (name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

export default function Feed() {
  const user = useAuthStore((state) => state.user);

  // ── Posts state ────────────────────────────────────────────────────────────
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [likingPostId, setLikingPostId] = useState(null);
  const [savingPostId, setSavingPostId] = useState(null);
  const [savedPosts, setSavedPosts] = useState(new Set());

  // ── Filter + pagination ────────────────────────────────────────────────────
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // ── Comment state ──────────────────────────────────────────────────────────
  const [expandedPosts, setExpandedPosts] = useState({});
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentsLoading, setCommentsLoading] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [submittingComments, setSubmittingComments] = useState({});
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  const [editingComment, setEditingComment] = useState(null);
  const [editCommentContent, setEditCommentContent] = useState('');
  const [updatingComment, setUpdatingComment] = useState(false);

  // ── Edit post modal ────────────────────────────────────────────────────────
  const [editingPost, setEditingPost] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [editTagsInput, setEditTagsInput] = useState('');
  const [updatingPost, setUpdatingPost] = useState(false);

  // ── Delete confirmation ────────────────────────────────────────────────────
  const [deletingPostId, setDeletingPostId] = useState(null);
  const [deletingPost, setDeletingPost] = useState(false);

  // ── Fetch posts ────────────────────────────────────────────────────────────

  const fetchPosts = useCallback(async (filter = activeFilter, pageNum = 1) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      const response = await getFeedPostsFiltered(pageNum, 10, filter);
      const fetched = response.data?.posts || [];
      const total = response.data?.totalPosts ?? response.data?.total ?? fetched.length;

      if (pageNum === 1) {
        setPosts(fetched);
      } else {
        setPosts((prev) => [...prev, ...fetched]);
      }

      setPage(pageNum);
      setHasMore(pageNum * 10 < total);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load posts.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    fetchPosts(activeFilter, 1);
  }, [activeFilter]);

  const handleFilterChange = (filterId) => {
    setActiveFilter(filterId);
    setPage(1);
    setExpandedPosts({});
  };

  const handleLoadMore = () => {
    fetchPosts(activeFilter, page + 1);
  };

  // ── Like ───────────────────────────────────────────────────────────────────

  const handleLike = async (postId) => {
    try {
      setLikingPostId(postId);
      const envelope = await togglePostLike(postId);
      const result = envelope?.data;

      if (!result || typeof result.isLiked !== 'boolean') {
        throw new Error('Invalid response from like API.');
      }

      const currentUserId = user?._id ?? user?.id;

      setPosts((currentPosts) =>
        currentPosts.map((post) => {
          if (post._id !== postId) return post;

          const normalizedLikes = (post.likes || []).map((like) => {
            if (!like) return null;
            if (typeof like === 'string') return like;
            if (like._id) return like._id.toString();
            return like.toString();
          }).filter(Boolean);

          const updatedLikes = result.isLiked
            ? [...new Set([...normalizedLikes, String(currentUserId)])]
            : normalizedLikes.filter((id) => id !== String(currentUserId));

          return { ...post, likes: updatedLikes, likesCount: result.likesCount };
        }),
      );
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Unable to update like.');
    } finally {
      setLikingPostId(null);
    }
  };

  const isLikedByMe = (post) => {
    const userId = user?._id ?? user?.id;
    if (!userId || !Array.isArray(post.likes)) return false;
    const userIdStr = String(userId);
    return post.likes.some((like) => {
      if (!like) return false;
      let likeIdStr;
      if (typeof like === 'string') likeIdStr = like;
      else if (like._id) likeIdStr = like._id.toString();
      else if (typeof like.toString === 'function') likeIdStr = like.toString();
      else return false;
      return likeIdStr === userIdStr;
    });
  };

  // ── Save ───────────────────────────────────────────────────────────────────

  const handleSave = async (postId) => {
    try {
      setSavingPostId(postId);
      await togglePostSave(postId);
      setSavedPosts((prev) => {
        const next = new Set(prev);
        if (next.has(postId)) next.delete(postId);
        else next.add(postId);
        return next;
      });
      toast.success(savedPosts.has(postId) ? 'Post unsaved.' : 'Post saved!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save post.');
    } finally {
      setSavingPostId(null);
    }
  };

  // ── Comments ───────────────────────────────────────────────────────────────

  const toggleComments = async (postId) => {
    const isExpanded = expandedPosts[postId];
    setExpandedPosts((current) => ({ ...current, [postId]: !isExpanded }));

    if (isExpanded || commentsByPost[postId]) return;

    try {
      setCommentsLoading((current) => ({ ...current, [postId]: true }));
      const response = await getPostComments(postId, 1, 20);
      setCommentsByPost((current) => ({ ...current, [postId]: response.data.comments || [] }));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load comments.');
      setExpandedPosts((current) => ({ ...current, [postId]: false }));
    } finally {
      setCommentsLoading((current) => ({ ...current, [postId]: false }));
    }
  };

  const handleAddComment = async (event, postId) => {
    event.preventDefault();
    const commentText = commentDrafts[postId]?.trim();
    if (!commentText) { toast.error('Please enter a comment.'); return; }
    if (commentText.length > 1000) { toast.error('Comments cannot exceed 1,000 characters.'); return; }

    try {
      setSubmittingComments((current) => ({ ...current, [postId]: true }));
      const response = await createComment(postId, commentText);
      const newComment = response.data.comment;
      if (!newComment) throw new Error('Comment was created, but the response was incomplete.');

      setCommentsByPost((current) => ({ ...current, [postId]: [newComment, ...(current[postId] || [])] }));
      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post._id === postId ? { ...post, commentsCount: (post.commentsCount || 0) + 1 } : post,
        ),
      );
      setCommentDrafts((current) => ({ ...current, [postId]: '' }));
      toast.success('Comment added!');
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Unable to add comment.');
    } finally {
      setSubmittingComments((current) => ({ ...current, [postId]: false }));
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    try {
      setDeletingCommentId(commentId);
      await deleteComment(commentId);
      setCommentsByPost((current) => ({
        ...current,
        [postId]: (current[postId] || []).filter((c) => c._id !== commentId),
      }));
      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post._id === postId ? { ...post, commentsCount: Math.max(0, (post.commentsCount || 0) - 1) } : post,
        ),
      );
      toast.success('Comment deleted.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete comment.');
    } finally {
      setDeletingCommentId(null);
    }
  };

  const openEditComment = (comment) => {
    setEditingComment(comment);
    setEditCommentContent(comment.content || '');
  };

  const closeEditComment = () => {
    setEditingComment(null);
    setEditCommentContent('');
  };

  const handleUpdateComment = async (event) => {
    event.preventDefault();
    if (!editingComment) return;
    if (!editCommentContent.trim()) { toast.error('Comment cannot be empty.'); return; }
    if (editCommentContent.trim().length > 1000) { toast.error('Comment cannot exceed 1,000 characters.'); return; }

    try {
      setUpdatingComment(true);
      const response = await updateComment(editingComment._id, editCommentContent.trim());
      const updatedComment = response.data.comment || response.data;

      setCommentsByPost((current) => ({
        ...current,
        [editingComment.post]: (current[editingComment.post] || []).map((c) =>
          c._id === editingComment._id ? { ...c, content: updatedComment.content } : c,
        ),
      }));
      toast.success('Comment updated successfully!');
      closeEditComment();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update comment.');
    } finally {
      setUpdatingComment(false);
    }
  };

  // ── Edit post ──────────────────────────────────────────────────────────────

  const openEditModal = (post) => {
    setEditingPost(post);
    setEditContent(post.content || '');
    setEditTagsInput(post.tags?.join(', ') || '');
  };

  const closeEditModal = () => {
    setEditingPost(null);
    setEditContent('');
    setEditTagsInput('');
  };

  const handleUpdatePost = async (event) => {
    event.preventDefault();
    if (!editingPost) return;
    if (!editContent.trim()) { toast.error('Post content cannot be empty.'); return; }

    const tags = [
      ...new Set(editTagsInput.split(',').map((tag) => tag.trim().replace(/^#/, '')).filter(Boolean)),
    ];
    if (tags.length > 10 || tags.some((tag) => tag.length > 30)) {
      toast.error('Use up to 10 tags, each no longer than 30 characters.');
      return;
    }

    try {
      setUpdatingPost(true);
      const response = await updatePost(editingPost._id, { content: editContent.trim(), tags });
      const updatedPost = response.data.post || response.data;

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post._id === editingPost._id
            ? { ...post, content: updatedPost.content, tags: updatedPost.tags }
            : post,
        ),
      );
      toast.success('Post updated successfully!');
      closeEditModal();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update post.');
    } finally {
      setUpdatingPost(false);
    }
  };

  // ── Delete post ────────────────────────────────────────────────────────────

  const openDeleteConfirmation = (postId) => setDeletingPostId(postId);
  const closeDeleteConfirmation = () => setDeletingPostId(null);

  const handleDeletePost = async () => {
    if (!deletingPostId) return;
    try {
      setDeletingPost(true);
      await deletePost(deletingPostId);
      setPosts((currentPosts) => currentPosts.filter((post) => post._id !== deletingPostId));
      toast.success('Post deleted successfully!');
      closeDeleteConfirmation();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to delete post.');
    } finally {
      setDeletingPost(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">
      {/* Composer */}
      <PostComposer user={user} onPostCreated={() => fetchPosts(activeFilter, 1)} />

      {/* Filter tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleFilterChange(tab.id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              activeFilter === tab.id
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 className="animate-spin text-blue-600" size={30} />
        </div>
      )}

      {/* Empty state */}
      {!loading && posts.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <MessageCircle size={36} className="mx-auto text-slate-300" />
          <h3 className="mt-4 font-semibold text-slate-800">No posts yet</h3>
          <p className="mt-2 text-sm text-slate-500">
            {activeFilter
              ? `No ${activeFilter} posts found. Try a different filter.`
              : 'Be the first to share something with your community.'}
          </p>
        </div>
      )}

      {/* Posts */}
      {!loading &&
        posts.map((post) => (
          <div key={post._id}>
            <PostCard
              post={post}
              currentUser={user}
              onLike={handleLike}
              onSave={handleSave}
              onDelete={openDeleteConfirmation}
              onEdit={openEditModal}
              onToggleComments={toggleComments}
              isLiked={isLikedByMe(post)}
              isSaved={savedPosts.has(post._id)}
            />

            {/* Inline comments */}
            {expandedPosts[post._id] && (
              <div className="rounded-b-2xl border border-t-0 border-slate-200 bg-white px-5 pb-5 pt-4">
                <h4 className="mb-4 font-semibold text-slate-800">Comments</h4>

                {/* Add comment */}
                <form onSubmit={(e) => handleAddComment(e, post._id)} className="mb-5 flex gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                    {getInitials(user?.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <textarea
                      value={commentDrafts[post._id] || ''}
                      onChange={(e) =>
                        setCommentDrafts((current) => ({ ...current, [post._id]: e.target.value }))
                      }
                      placeholder="Write a comment..."
                      maxLength={1000}
                      rows={2}
                      className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    />
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-slate-400">{(commentDrafts[post._id] || '').length}/1000</span>
                      <button
                        type="submit"
                        disabled={submittingComments[post._id] || !commentDrafts[post._id]?.trim()}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {submittingComments[post._id] ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                        Comment
                      </button>
                    </div>
                  </div>
                </form>

                {/* Comments loading */}
                {commentsLoading[post._id] && (
                  <div className="flex justify-center py-5">
                    <Loader2 size={22} className="animate-spin text-blue-600" />
                  </div>
                )}

                {/* Empty comments */}
                {!commentsLoading[post._id] && commentsByPost[post._id]?.length === 0 && (
                  <p className="py-4 text-center text-sm text-slate-400">
                    No comments yet. Start the conversation!
                  </p>
                )}

                {/* Comments list */}
                {!commentsLoading[post._id] &&
                  (commentsByPost[post._id] || []).map((comment) => {
                    const commentAuthorId =
                      typeof comment.author === 'string' ? comment.author : comment.author?._id;

                    const isMyComment = (() => {
                      if (!commentAuthorId || !user) return false;
                      const authorIdStr =
                        typeof commentAuthorId === 'string'
                          ? commentAuthorId
                          : commentAuthorId.toString();
                      const currentUserId = user._id ?? user.id;
                      if (!currentUserId) return false;
                      return authorIdStr === String(currentUserId);
                    })();

                    return (
                      <div
                        key={comment._id}
                        className="flex gap-3 border-t border-slate-100 py-4 first:border-0"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cyan-100 text-xs font-bold text-cyan-800">
                          {getInitials(comment.author?.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-slate-800">
                                {comment.author?.name || 'ConnectMinds Member'}
                              </p>
                              <p className="text-xs text-slate-400">
                                {new Date(comment.createdAt).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                            {isMyComment && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => openEditComment(comment)}
                                  disabled={deletingCommentId === comment._id || updatingComment}
                                  title="Edit comment"
                                  className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                                >
                                  <Edit2 size={16} />
                                </button>
                                <button
                                  onClick={() => handleDeleteComment(post._id, comment._id)}
                                  disabled={deletingCommentId === comment._id}
                                  title="Delete comment"
                                  className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                                >
                                  {deletingCommentId === comment._id ? (
                                    <Loader2 size={16} className="animate-spin" />
                                  ) : (
                                    <Trash2 size={16} />
                                  )}
                                </button>
                              </div>
                            )}
                          </div>

                          {editingComment?._id === comment._id ? (
                            <form onSubmit={handleUpdateComment} className="mt-2">
                              <textarea
                                value={editCommentContent}
                                onChange={(e) => setEditCommentContent(e.target.value)}
                                maxLength={1000}
                                rows={3}
                                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                disabled={updatingComment}
                                autoFocus
                              />
                              <div className="mt-2 flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={closeEditComment}
                                  disabled={updatingComment}
                                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  disabled={updatingComment || !editCommentContent.trim()}
                                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {updatingComment ? <Loader2 size={14} className="animate-spin" /> : null}
                                  Save
                                </button>
                              </div>
                            </form>
                          ) : (
                            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                              {comment.content}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        ))}

      {/* Load more */}
      {!loading && hasMore && (
        <div className="flex justify-center">
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition disabled:opacity-50"
          >
            {loadingMore ? <Loader2 size={16} className="animate-spin" /> : null}
            {loadingMore ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}

      {/* Edit Post Modal */}
      {editingPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={closeEditModal}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Edit Post</h2>
              <button
                onClick={closeEditModal}
                disabled={updatingPost}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdatePost} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Content</label>
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  maxLength={2000}
                  rows={5}
                  className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  disabled={updatingPost}
                />
                <p className="mt-1 text-right text-xs text-slate-400">{editContent.length}/2000</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Tags (comma separated)</label>
                <input
                  type="text"
                  value={editTagsInput}
                  onChange={(e) => setEditTagsInput(e.target.value)}
                  placeholder="React, AI, JavaScript"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-400"
                  disabled={updatingPost}
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={updatingPost}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingPost || !editContent.trim()}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updatingPost ? <Loader2 size={17} className="animate-spin" /> : null}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Post Confirmation */}
      {deletingPostId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={closeDeleteConfirmation}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Delete Post</h2>
              <button
                onClick={closeDeleteConfirmation}
                disabled={deletingPost}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>
            <p className="mt-4 text-sm text-slate-600">
              Are you sure you want to delete this post? This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={closeDeleteConfirmation}
                disabled={deletingPost}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeletePost}
                disabled={deletingPost}
                className="flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingPost ? <Loader2 size={17} className="animate-spin" /> : <Trash2 size={16} />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
