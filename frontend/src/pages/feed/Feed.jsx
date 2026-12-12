import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Send,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Globe,
  Loader2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Trash2,
  Edit2,
  X,
} from "lucide-react";

import {
  createPost,
  getFeedPosts,
  togglePostLike,
  updatePost,
  deletePost,
} from "../../services/postService";

import {
  getPostComments,
  createComment,
  deleteComment,
  updateComment,
} from "../../services/commentService";

import useAuthStore from "../../store/authStore";

export default function Feed() {
  const user = useAuthStore((state) => state.user);

  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");

  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [likingPostId, setLikingPostId] = useState(null);

  const [expandedPosts, setExpandedPosts] = useState({});
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentsLoading, setCommentsLoading] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [submittingComments, setSubmittingComments] = useState({});
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  // Edit comment state
  const [editingComment, setEditingComment] = useState(null);
  const [editCommentContent, setEditCommentContent] = useState("");
  const [updatingComment, setUpdatingComment] = useState(false);

  // Edit post modal state
  const [editingPost, setEditingPost] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [editTagsInput, setEditTagsInput] = useState("");
  const [updatingPost, setUpdatingPost] = useState(false);

  // Delete post confirmation state
  const [deletingPostId, setDeletingPostId] = useState(null);
  const [deletingPost, setDeletingPost] = useState(false);

  // Dropdown menu state
  const [openDropdownPostId, setOpenDropdownPostId] = useState(null);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const response = await getFeedPosts(1, 10);
      setPosts(response.data.posts || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load posts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handleCreatePost = async (event) => {
    event.preventDefault();

    if (!content.trim()) {
      toast.error("Please write something before posting.");
      return;
    }

    const tags = [
      ...new Set(
        tagsInput
          .split(",")
          .map((tag) => tag.trim().replace(/^#/, ""))
          .filter(Boolean),
      ),
    ];

    if (tags.length > 10 || tags.some((tag) => tag.length > 30)) {
      toast.error("Use up to 10 tags, each no longer than 30 characters.");
      return;
    }

    try {
      setPosting(true);

      await createPost({
        content: content.trim(),
        tags,
        visibility: "public",
      });

      setContent("");
      setTagsInput("");

      toast.success("Your post has been published!");
      await fetchPosts();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to publish post.");
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId) => {
    try {
      setLikingPostId(postId);

      // togglePostLike returns response.data from axios:
      // { success, message, data: { postId, isLiked, likesCount } }
      const envelope = await togglePostLike(postId);
      const result = envelope?.data;

      if (!result || typeof result.isLiked !== "boolean") {
        throw new Error("Invalid response from like API.");
      }

      const currentUserId = user?._id ?? user?.id;

      setPosts((currentPosts) =>
        currentPosts.map((post) => {
          if (post._id !== postId) return post;

          // Normalize the existing likes array to plain strings.
          const normalizedLikes = (post.likes || []).map((like) => {
            if (!like) return null;
            if (typeof like === "string") return like;
            if (like._id) return like._id.toString();
            return like.toString();
          }).filter(Boolean);

          const updatedLikes = result.isLiked
            ? // Add current user (deduplicated).
              [...new Set([...normalizedLikes, String(currentUserId)])]
            : // Remove current user.
              normalizedLikes.filter((id) => id !== String(currentUserId));

          return {
            ...post,
            likes: updatedLikes,
            likesCount: result.likesCount,
          };
        }),
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to update like.",
      );
    } finally {
      setLikingPostId(null);
    }
  };

  const isLikedByMe = (post) => {
    const userId = user?._id ?? user?.id;

    if (!userId || !Array.isArray(post.likes)) {
      return false;
    }

    const userIdStr = String(userId);

    return post.likes.some((like) => {
      if (!like) return false;

      let likeIdStr;
      if (typeof like === "string") {
        likeIdStr = like;
      } else if (like._id) {
        likeIdStr = like._id.toString();
      } else if (typeof like.toString === "function") {
        likeIdStr = like.toString();
      } else {
        return false;
      }

      return likeIdStr === userIdStr;
    });
  };

  const toggleComments = async (postId) => {
    const isExpanded = expandedPosts[postId];

    setExpandedPosts((current) => ({
      ...current,
      [postId]: !isExpanded,
    }));

    if (isExpanded || commentsByPost[postId]) {
      return;
    }

    try {
      setCommentsLoading((current) => ({
        ...current,
        [postId]: true,
      }));

      const response = await getPostComments(postId, 1, 20);

      setCommentsByPost((current) => ({
        ...current,
        [postId]: response.data.comments || [],
      }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load comments.");

      setExpandedPosts((current) => ({
        ...current,
        [postId]: false,
      }));
    } finally {
      setCommentsLoading((current) => ({
        ...current,
        [postId]: false,
      }));
    }
  };

  const handleAddComment = async (event, postId) => {
    event.preventDefault();

    const commentText = commentDrafts[postId]?.trim();

    if (!commentText) {
      toast.error("Please enter a comment.");
      return;
    }

    if (commentText.length > 1000) {
      toast.error("Comments cannot exceed 1,000 characters.");
      return;
    }

    try {
      setSubmittingComments((current) => ({
        ...current,
        [postId]: true,
      }));

      const response = await createComment(postId, commentText);
      const newComment = response.data.comment;

      if (!newComment) {
        throw new Error(
          "Comment was created, but the response was incomplete.",
        );
      }

      setCommentsByPost((current) => ({
        ...current,
        [postId]: [newComment, ...(current[postId] || [])],
      }));

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post._id === postId
            ? {
                ...post,
                commentsCount: (post.commentsCount || 0) + 1,
              }
            : post,
        ),
      );

      setCommentDrafts((current) => ({
        ...current,
        [postId]: "",
      }));

      toast.success("Comment added!");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to add comment.",
      );
    } finally {
      setSubmittingComments((current) => ({
        ...current,
        [postId]: false,
      }));
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    try {
      setDeletingCommentId(commentId);

      await deleteComment(commentId);

      setCommentsByPost((current) => ({
        ...current,
        [postId]: (current[postId] || []).filter(
          (comment) => comment._id !== commentId,
        ),
      }));

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post._id === postId
            ? {
                ...post,
                commentsCount: Math.max(0, (post.commentsCount || 0) - 1),
              }
            : post,
        ),
      );

      toast.success("Comment deleted.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to delete comment.");
    } finally {
      setDeletingCommentId(null);
    }
  };

  const openEditComment = (comment) => {
    setEditingComment(comment);
    setEditCommentContent(comment.content || "");
  };

  const closeEditComment = () => {
    setEditingComment(null);
    setEditCommentContent("");
  };

  const handleUpdateComment = async (event) => {
    event.preventDefault();

    if (!editingComment) return;

    if (!editCommentContent.trim()) {
      toast.error("Comment cannot be empty.");
      return;
    }

    if (editCommentContent.trim().length > 1000) {
      toast.error("Comment cannot exceed 1,000 characters.");
      return;
    }

    try {
      setUpdatingComment(true);

      const response = await updateComment(editingComment._id, editCommentContent.trim());

      const updatedComment = response.data.comment || response.data;

      setCommentsByPost((current) => ({
        ...current,
        [editingComment.post]: (current[editingComment.post] || []).map((comment) =>
          comment._id === editingComment._id
            ? { ...comment, content: updatedComment.content }
            : comment,
        ),
      }));

      toast.success("Comment updated successfully!");
      closeEditComment();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update comment.");
    } finally {
      setUpdatingComment(false);
    }
  };

  const isPostAuthor = (post) => {
    const authorId = post.author?._id ?? post.author?.id;
    const userId = user?._id ?? user?.id;

    if (!authorId || !userId) return false;

    return String(authorId) === String(userId);
  };

  const openEditModal = (post) => {
    setEditingPost(post);
    setEditContent(post.content || "");
    setEditTagsInput(post.tags?.join(", ") || "");
  };

  const closeEditModal = () => {
    setEditingPost(null);
    setEditContent("");
    setEditTagsInput("");
  };

  const handleUpdatePost = async (event) => {
    event.preventDefault();

    if (!editingPost) return;

    if (!editContent.trim()) {
      toast.error("Post content cannot be empty.");
      return;
    }

    const tags = [
      ...new Set(
        editTagsInput
          .split(",")
          .map((tag) => tag.trim().replace(/^#/, ""))
          .filter(Boolean),
      ),
    ];

    if (tags.length > 10 || tags.some((tag) => tag.length > 30)) {
      toast.error("Use up to 10 tags, each no longer than 30 characters.");
      return;
    }

    try {
      setUpdatingPost(true);

      const response = await updatePost(editingPost._id, {
        content: editContent.trim(),
        tags,
      });

      const updatedPost = response.data.post || response.data;

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post._id === editingPost._id
            ? {
                ...post,
                content: updatedPost.content,
                tags: updatedPost.tags,
              }
            : post,
        ),
      );

      toast.success("Post updated successfully!");
      closeEditModal();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update post.");
    } finally {
      setUpdatingPost(false);
    }
  };

  const openDeleteConfirmation = (postId) => {
    setDeletingPostId(postId);
  };

  const closeDeleteConfirmation = () => {
    setDeletingPostId(null);
  };

  const handleDeletePost = async () => {
    if (!deletingPostId) return;

    try {
      setDeletingPost(true);

      await deletePost(deletingPostId);

      setPosts((currentPosts) =>
        currentPosts.filter((post) => post._id !== deletingPostId),
      );

      toast.success("Post deleted successfully!");
      closeDeleteConfirmation();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to delete post.");
    } finally {
      setDeletingPost(false);
    }
  };

  const getInitials = (name = "User") =>
    name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  const formatDate = (date) => {
    const value = new Date(date);

    return value.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
            Your community
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Community Feed
          </h1>

          <p className="mt-2 text-slate-500">
            Share ideas, exchange knowledge, and grow together.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <main className="min-w-0 space-y-6">
            {/* Create post */}
            <form
              onSubmit={handleCreatePost}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                  {getInitials(user?.name)}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="mb-3 font-semibold text-slate-800">
                    Share something with your community
                  </p>

                  <textarea
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    placeholder="What's on your mind? Share what you're learning..."
                    maxLength={2000}
                    rows={4}
                    className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />

                  <div className="mt-2 flex justify-between text-xs text-slate-400">
                    <span>Maximum 2,000 characters</span>
                    <span>{content.length}/2000</span>
                  </div>

                  <input
                    value={tagsInput}
                    onChange={(event) => setTagsInput(event.target.value)}
                    placeholder="Add tags separated by commas (React, AI, JavaScript)"
                    className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-400"
                  />

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Globe size={17} />
                      <span>Public post</span>
                    </div>

                    <button
                      type="submit"
                      disabled={posting || !content.trim()}
                      className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {posting ? (
                        <Loader2 size={17} className="animate-spin" />
                      ) : (
                        <Send size={16} />
                      )}
                      {posting ? "Publishing..." : "Publish"}
                    </button>
                  </div>
                </div>
              </div>
            </form>

            {/* Feed heading */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Recent posts</h2>

              <button
                onClick={fetchPosts}
                disabled={loading}
                className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                <RefreshCw size={15} />
                Refresh
              </button>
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
                <h3 className="mt-4 font-semibold text-slate-800">
                  No posts yet
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Be the first to share something with your community.
                </p>
              </div>
            )}

            {/* Posts */}
            {!loading &&
              posts.map((post) => (
                <article
                  key={post._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      {post.author?.profile?.avatar ? (
                        <img
                          src={post.author.profile.avatar}
                          alt={post.author.name}
                          className="h-11 w-11 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cyan-100 font-bold text-cyan-800">
                          {getInitials(post.author?.name)}
                        </div>
                      )}

                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-slate-900">
                          {post.author?.name || "ConnectMinds Member"}
                        </h3>
                        <p className="text-xs text-slate-400">
                          {formatDate(post.createdAt)} · Public
                        </p>
                      </div>
                    </div>

                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenDropdownPostId(
                            openDropdownPostId === post._id ? null : post._id,
                          );
                        }}
                        className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                        aria-label="Post options"
                      >
                        <MoreHorizontal size={21} />
                      </button>

                      {openDropdownPostId === post._id && isPostAuthor(post) && (
                        <div
                          className="absolute right-0 mt-2 w-40 rounded-lg border border-slate-200 bg-white shadow-lg py-1 z-10"
                          role="menu"
                        >
                          <button
                            onClick={() => {
                              openEditModal(post);
                              setOpenDropdownPostId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                            role="menuitem"
                          >
                            <Edit2 size={16} />
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              openDeleteConfirmation(post._id);
                              setOpenDropdownPostId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 transition"
                            role="menuitem"
                          >
                            <Trash2 size={16} />
                            Delete
                          </button>
                        </div>
                      )}

                      {openDropdownPostId === post._id && (
                        <div
                          className="fixed inset-0 z-0"
                          onClick={() => setOpenDropdownPostId(null)}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>

                  <p className="mt-5 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
                    {post.content}
                  </p>

                  {post.tags?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Post actions */}
                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <button
                      onClick={() => handleLike(post._id)}
                      disabled={likingPostId === post._id}
                      className={`flex items-center gap-2 text-sm font-medium transition ${
                        isLikedByMe(post)
                          ? "text-rose-600"
                          : "text-slate-500 hover:text-rose-600"
                      }`}
                    >
                      <Heart
                        size={19}
                        fill={isLikedByMe(post) ? "currentColor" : "none"}
                      />
                      {post.likes?.length || 0} Likes
                    </button>

                    <button
                      onClick={() => toggleComments(post._id)}
                      className="flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-blue-600"
                    >
                      <MessageCircle size={18} />
                      {post.commentsCount || 0} Comments
                      {expandedPosts[post._id] ? (
                        <ChevronUp size={16} />
                      ) : (
                        <ChevronDown size={16} />
                      )}
                    </button>
                  </div>

                  {/* Comments section */}
                  {expandedPosts[post._id] && (
                    <div className="mt-4 border-t border-slate-100 pt-4">
                      <h4 className="mb-4 font-semibold text-slate-800">
                        Comments
                      </h4>

                      {/* Add comment */}
                      <form
                        onSubmit={(event) => handleAddComment(event, post._id)}
                        className="mb-5 flex gap-3"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                          {getInitials(user?.name)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <textarea
                            value={commentDrafts[post._id] || ""}
                            onChange={(event) =>
                              setCommentDrafts((current) => ({
                                ...current,
                                [post._id]: event.target.value,
                              }))
                            }
                            placeholder="Write a comment..."
                            maxLength={1000}
                            rows={2}
                            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                          />

                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-xs text-slate-400">
                              {(commentDrafts[post._id] || "").length}/1000
                            </span>

                            <button
                              type="submit"
                              disabled={
                                submittingComments[post._id] ||
                                !commentDrafts[post._id]?.trim()
                              }
                              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {submittingComments[post._id] ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Send size={14} />
                              )}
                              Comment
                            </button>
                          </div>
                        </div>
                      </form>

                      {/* Comments loading */}
                      {commentsLoading[post._id] && (
                        <div className="flex justify-center py-5">
                          <Loader2
                            size={22}
                            className="animate-spin text-blue-600"
                          />
                        </div>
                      )}

                      {/* Comments list */}
                      {!commentsLoading[post._id] &&
                        commentsByPost[post._id]?.length === 0 && (
                          <p className="py-4 text-center text-sm text-slate-400">
                            No comments yet. Start the conversation!
                          </p>
                        )}

                      {!commentsLoading[post._id] &&
                        (commentsByPost[post._id] || []).map((comment) => {
                          const commentAuthorId =
                            typeof comment.author === "string"
                              ? comment.author
                              : comment.author?._id;

                          const isMyComment = (() => {
                            if (!commentAuthorId || !user) return false;
                            const authorIdStr =
                              typeof commentAuthorId === "string"
                                ? commentAuthorId
                                : commentAuthorId.toString();
                            const currentUserId = user._id ?? user.id;
                            if (!currentUserId) return false;
                            const userIdStr = String(currentUserId);
                            return authorIdStr === userIdStr;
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
                                      {comment.author?.name ||
                                        "ConnectMinds Member"}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                      {formatDate(comment.createdAt)}
                                    </p>
                                  </div>

                                  {isMyComment && (
                                    <div className="flex items-center gap-1">
                                      <button
                                        onClick={() => openEditComment(comment)}
                                        disabled={
                                          deletingCommentId === comment._id ||
                                          updatingComment
                                        }
                                        title="Edit comment"
                                        className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                                      >
                                        <Edit2 size={16} />
                                      </button>
                                      <button
                                        onClick={() =>
                                          handleDeleteComment(
                                            post._id,
                                            comment._id,
                                          )
                                        }
                                        disabled={
                                          deletingCommentId === comment._id
                                        }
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
                                      onChange={(event) =>
                                        setEditCommentContent(event.target.value)
                                      }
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
                                        {updatingComment ? (
                                          <Loader2 size={14} className="animate-spin" />
                                        ) : null}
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
                </article>
              ))}
          </main>

          {/* Sidebar */}
          <aside className="hidden space-y-5 lg:block">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">
                Welcome to ConnectMinds
              </h3>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                A community built around learning, sharing knowledge, and
                connecting with people who share your interests.
              </p>

              <div className="mt-4 rounded-xl bg-blue-50 p-3 text-center">
                <p className="text-sm font-bold text-blue-700">
                  Connect. Share. Inspire. Grow.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">Community Guidelines</h3>

              <ul className="mt-3 space-y-3 text-sm text-slate-500">
                <li>• Share useful knowledge.</li>
                <li>• Respect different perspectives.</li>
                <li>• Encourage fellow learners.</li>
                <li>• Keep discussions constructive.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {/* Edit Post Modal */}
      {editingPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => closeEditModal()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-post-title"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="edit-post-title" className="text-lg font-bold text-slate-900">
                Edit Post
              </h2>
              <button
                onClick={closeEditModal}
                disabled={updatingPost}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition disabled:opacity-50"
                aria-label="Close edit modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdatePost} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="edit-content"
                  className="block text-sm font-medium text-slate-700"
                >
                  Content
                </label>
                <textarea
                  id="edit-content"
                  value={editContent}
                  onChange={(event) => setEditContent(event.target.value)}
                  maxLength={2000}
                  rows={5}
                  className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  disabled={updatingPost}
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {editContent.length}/2000
                </p>
              </div>

              <div>
                <label
                  htmlFor="edit-tags"
                  className="block text-sm font-medium text-slate-700"
                >
                  Tags (comma separated)
                </label>
                <input
                  id="edit-tags"
                  type="text"
                  value={editTagsInput}
                  onChange={(event) => setEditTagsInput(event.target.value)}
                  placeholder="React, AI, JavaScript"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-400"
                  disabled={updatingPost}
                />
                <p className="mt-1 text-xs text-slate-400">
                  Up to 10 tags, each no longer than 30 characters.
                </p>
              </div>

              <div className="mt-2 flex justify-end gap-3">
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
                  {updatingPost ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : null}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Post Confirmation Dialog */}
      {deletingPostId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={closeDeleteConfirmation}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-post-title"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 id="delete-post-title" className="text-lg font-bold text-slate-900">
                Delete Post
              </h2>
              <button
                onClick={closeDeleteConfirmation}
                disabled={deletingPost}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition disabled:opacity-50"
                aria-label="Close delete confirmation"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-4">
              <p className="text-sm text-slate-600">
                Are you sure you want to delete this post? This action cannot be
                undone. The post will be permanently removed from the feed.
              </p>
            </div>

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
                {deletingPost ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
