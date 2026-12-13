import { useEffect, useState, useCallback } from "react";
import {
  ChevronDown,
  Send,
  Trash2,
  Layers,
  FileText,
  GitBranch,
  Code2,
  Terminal,
  Video,
  Globe,
  FileArchive,
  PenSquare,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getFeedPostsFiltered,
  togglePostLike,
  togglePostReaction,
  updatePost,
  deletePost,
  togglePostSave,
} from "../../services/postService";
import {
  getPostComments,
  createComment,
  deleteComment,
  updateComment,
} from "../../services/commentService";
import { listCompetitions } from "../../services/competitionService";
import { listCircles } from "../../services/circleService";

import useAuthStore from "../../store/authStore";
import PostCard from "../../components/posts/PostCard";
import CommentThread from "../../components/comments/CommentThread";
import Avatar from "../../components/common/Avatar";
import EcosystemBand from "../../components/home/EcosystemBand";

import PageIntro from "../../components/ui/PageIntro";
import Menu from "../../components/ui/Menu";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import EmptyState from "../../components/ui/EmptyState";
import { ContributionSkeleton } from "../../components/ui/Skeleton";
import { Field, TextArea, TextInput } from "../../components/ui/Field";

const RESOURCE_FILTERS = [
  { id: "", label: "All knowledge", Icon: Layers },
  { id: "document", label: "Documents", Icon: FileText },
  { id: "github", label: "GitHub repos", Icon: GitBranch },
  { id: "code", label: "Code snippets", Icon: Code2 },
  { id: "dsa", label: "DSA solutions", Icon: Terminal },
  { id: "video", label: "Videos", Icon: Video },
  { id: "link", label: "Web links", Icon: Globe },
  { id: "archive", label: "Archives", Icon: FileArchive },
];

export default function Feed() {
  const user = useAuthStore((state) => state.user);
  const currentUserId = user?._id || user?.id;

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resourceFilter, setResourceFilter] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [liveCompetitions, setLiveCompetitions] = useState([]);
  const [topCircles, setTopCircles] = useState([]);

  const [expandedPosts, setExpandedPosts] = useState({});
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentsLoading, setCommentsLoading] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [submittingComments, setSubmittingComments] = useState({});

  const [editingComment, setEditingComment] = useState(null);
  const [editCommentContent, setEditCommentContent] = useState("");
  const [updatingComment, setUpdatingComment] = useState(false);

  const [editingPost, setEditingPost] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editTagsInput, setEditTagsInput] = useState("");
  const [updatingPost, setUpdatingPost] = useState(false);

  const [deletingPostId, setDeletingPostId] = useState(null);
  const [deletingPost, setDeletingPost] = useState(false);

  const fetchPosts = useCallback(
    async (kind = resourceFilter, pageNum = 1) => {
      try {
        if (pageNum !== 1) setLoadingMore(true);

        const response = await getFeedPostsFiltered(pageNum, 10, "", "", kind);
        const fetched = response.data?.posts || [];
        const total = response.data?.pagination?.totalPosts ?? fetched.length;

        setPosts((previous) => (pageNum === 1 ? fetched : [...previous, ...fetched]));
        setPage(pageNum);
        setHasMore(pageNum * 10 < total);
      } catch (error) {
        toast.error(error.response?.data?.message || "Unable to load feed.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [resourceFilter],
  );

  useEffect(() => {
    // Fetching when the resource filter changes is the intended use of an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPosts(resourceFilter, 1);
  }, [resourceFilter, fetchPosts]);

  useEffect(() => {
    Promise.allSettled([listCompetitions({ page: 1 }), listCircles({ page: 1 })]).then(
      ([competitionResult, circleResult]) => {
        if (competitionResult.status === "fulfilled") {
          setLiveCompetitions((competitionResult.value.data?.competitions || []).slice(0, 3));
        }
        if (circleResult.status === "fulfilled") {
          setTopCircles((circleResult.value.data?.circles || []).slice(0, 3));
        }
      },
    );
  }, []);

  const handleLike = async (postId) => {
    try {
      const envelope = await togglePostLike(postId);
      const result = envelope?.data;
      if (!result) return;
      setPosts((current) =>
        current.map((post) => {
          if (post._id !== postId) return post;
          const likes = (post.likes || []).map((like) => String(like?._id || like));
          const updated = result.isLiked
            ? [...new Set([...likes, String(currentUserId)])]
            : likes.filter((id) => id !== String(currentUserId));
          return { ...post, likes: updated, likesCount: result.likesCount };
        }),
      );
    } catch {
      toast.error("Unable to update like.");
    }
  };

  const handleReact = async (postId, reactionType) => {
    try {
      const res = await togglePostReaction(postId, reactionType);
      const { active } = res.data || {};
      setPosts((current) =>
        current.map((post) => {
          if (post._id !== postId) return post;
          const previous = (post.reactions?.[reactionType] || []).map((id) =>
            String(id?._id || id),
          );
          const next = active
            ? [...new Set([...previous, String(currentUserId)])]
            : previous.filter((id) => id !== String(currentUserId));
          return {
            ...post,
            reactions: { ...(post.reactions || {}), [reactionType]: next },
          };
        }),
      );
    } catch {
      toast.error("Unable to update reaction.");
    }
  };

  const handleSave = async (postId) => {
    try {
      const res = await togglePostSave(postId);
      const isSaved = res.data?.isSaved;
      setPosts((current) =>
        current.map((post) => {
          if (post._id !== postId) return post;
          const saved = (post.saved || []).map((id) => String(id?._id || id));
          const nextSaved = isSaved
            ? [...new Set([...saved, String(currentUserId)])]
            : saved.filter((id) => id !== String(currentUserId));
          return { ...post, saved: nextSaved };
        }),
      );
      toast.success(isSaved ? "Saved to Library!" : "Removed from Library.");
    } catch {
      toast.error("Unable to save post.");
    }
  };

  const isLikedByMe = (post) =>
    Boolean(
      currentUserId &&
        Array.isArray(post.likes) &&
        post.likes.some((like) => String(like?._id || like) === String(currentUserId)),
    );

  const isSavedByMe = (post) =>
    Boolean(
      currentUserId &&
        Array.isArray(post.saved) &&
        post.saved.some((entry) => String(entry?._id || entry) === String(currentUserId)),
    );

  const toggleComments = async (postId) => {
    const isExpanded = expandedPosts[postId];
    setExpandedPosts((current) => ({ ...current, [postId]: !isExpanded }));
    if (isExpanded || commentsByPost[postId]) return;

    try {
      setCommentsLoading((current) => ({ ...current, [postId]: true }));
      const res = await getPostComments(postId, 1, 20);
      setCommentsByPost((current) => ({ ...current, [postId]: res.data?.comments || [] }));
    } catch {
      toast.error("Unable to load comments.");
      setExpandedPosts((current) => ({ ...current, [postId]: false }));
    } finally {
      setCommentsLoading((current) => ({ ...current, [postId]: false }));
    }
  };

  const handleAddComment = async (event, postId) => {
    event.preventDefault();
    const text = commentDrafts[postId]?.trim();
    if (!text) return;
    try {
      setSubmittingComments((current) => ({ ...current, [postId]: true }));
      const res = await createComment(postId, text);
      const newComment = res.data?.comment;
      if (newComment) {
        setCommentsByPost((current) => ({
          ...current,
          [postId]: [newComment, ...(current[postId] || [])],
        }));
        setPosts((current) =>
          current.map((post) =>
            post._id === postId
              ? { ...post, commentsCount: (post.commentsCount || 0) + 1 }
              : post,
          ),
        );
        setCommentDrafts((current) => ({ ...current, [postId]: "" }));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to add comment.");
    } finally {
      setSubmittingComments((current) => ({ ...current, [postId]: false }));
    }
  };

  const handleLikeComment = (commentId, payload) => {
    if (!payload) return;
    setCommentsByPost((current) => {
      const next = {};
      Object.entries(current).forEach(([postId, list]) => {
        next[postId] = list.map((comment) => {
          if (comment._id !== commentId) return comment;
          const previous = (comment.likes || []).map((like) => String(like?._id || like));
          const likes = payload.isLiked
            ? [...new Set([...previous, String(currentUserId)])]
            : previous.filter((id) => id !== String(currentUserId));
          return { ...comment, likes, likesCount: payload.likesCount ?? likes.length };
        });
      });
      return next;
    });
  };

  const handleDeleteComment = async (postId, commentId) => {
    try {
      await deleteComment(commentId);
      setCommentsByPost((current) => ({
        ...current,
        [postId]: (current[postId] || []).filter((comment) => comment._id !== commentId),
      }));
      setPosts((current) =>
        current.map((post) =>
          post._id === postId
            ? { ...post, commentsCount: Math.max(0, (post.commentsCount || 0) - 1) }
            : post,
        ),
      );
      toast.success("Comment deleted.");
    } catch {
      toast.error("Unable to delete comment.");
    }
  };

  const handleUpdateComment = async (event) => {
    event.preventDefault();
    if (!editingComment || !editCommentContent.trim()) return;
    try {
      setUpdatingComment(true);
      const res = await updateComment(editingComment._id, editCommentContent.trim());
      const updated = res.data?.comment || res.data;
      setCommentsByPost((current) => ({
        ...current,
        [editingComment.post]: (current[editingComment.post] || []).map((comment) =>
          comment._id === editingComment._id ? { ...comment, content: updated.content } : comment,
        ),
      }));
      setEditingComment(null);
      toast.success("Comment updated.");
    } catch {
      toast.error("Unable to update comment.");
    } finally {
      setUpdatingComment(false);
    }
  };

  const openEditModal = (post) => {
    setEditingPost(post);
    setEditTitle(post.title || "");
    setEditContent(post.content || "");
    setEditTagsInput((post.tags || []).join(", "));
  };

  const handleUpdatePost = async (event) => {
    event.preventDefault();
    if (!editingPost) return;
    const tags = [
      ...new Set(
        editTagsInput
          .split(",")
          .map((tag) => tag.trim().replace(/^#/, ""))
          .filter(Boolean),
      ),
    ].slice(0, 10);

    try {
      setUpdatingPost(true);
      const res = await updatePost(editingPost._id, {
        title: editTitle.trim(),
        content: editContent.trim(),
        tags,
      });
      const updated = res.data?.post || res.data;
      setPosts((current) =>
        current.map((post) =>
          post._id === editingPost._id
            ? { ...post, title: updated.title, content: updated.content, tags: updated.tags }
            : post,
        ),
      );
      setEditingPost(null);
      toast.success("Knowledge post updated!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update post.");
    } finally {
      setUpdatingPost(false);
    }
  };

  const handleDeletePost = async () => {
    if (!deletingPostId) return;
    try {
      setDeletingPost(true);
      await deletePost(deletingPostId);
      setPosts((current) => current.filter((post) => post._id !== deletingPostId));
      setDeletingPostId(null);
      toast.success("Post deleted.");
    } catch {
      toast.error("Unable to delete post.");
    } finally {
      setDeletingPost(false);
    }
  };

  const activeFilter =
    RESOURCE_FILTERS.find((filter) => filter.id === resourceFilter) || RESOURCE_FILTERS[0];

  return (
    <div>
      <PageIntro
        title="Knowledge stream"
        description="Read what the community has published, and add what you know."
        actions={
          <Button to="/create" variant="primary" icon={PenSquare}>
            Write contribution
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 py-4">
        <Menu
          align="start"
          width="min-w-[13rem]"
          label="Filter by resource type"
          items={RESOURCE_FILTERS.map((filter) => ({
            id: filter.id || "all",
            label: filter.label,
            icon: filter.Icon,
            selected: filter.id === resourceFilter,
            onSelect: () => setResourceFilter(filter.id),
          }))}
          trigger={
            <button
              type="button"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-line-strong"
            >
              {activeFilter.label}
              <ChevronDown size={14} className="text-ink-muted" aria-hidden="true" />
            </button>
          }
        />

      </div>

      {loading ? (
        <div className="divide-y divide-line">
          <ContributionSkeleton lead />
          <ContributionSkeleton />
          <ContributionSkeleton />
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No contributions here yet"
          description={
            resourceFilter
              ? "Nothing matches this filter. Try another resource type, or publish the first one."
              : "Be the first to publish a structured contribution."
          }
          action={
            resourceFilter ? (
              <Button variant="secondary" onClick={() => setResourceFilter("")}>
                Clear filter
              </Button>
            ) : (
              <Button to="/create" variant="primary" icon={PenSquare}>
                Write contribution
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="divide-y divide-line">
            {posts.map((post, index) => (
              <div key={post._id}>
                <PostCard
                  post={post}
                  currentUser={user}
                  variant={index === 0 && page === 1 ? "lead" : "default"}
                  onLike={handleLike}
                  onReact={handleReact}
                  onSave={handleSave}
                  onDelete={(id) => setDeletingPostId(id)}
                  onEdit={openEditModal}
                  onToggleComments={toggleComments}
                  isLiked={isLikedByMe(post)}
                  isSaved={isSavedByMe(post)}
                />

                {expandedPosts[post._id] && (
                  <div className="border-t border-line pb-7 pt-4">
                    <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      Discussion
                    </h3>

                    <form onSubmit={(event) => handleAddComment(event, post._id)} className="mt-3 flex gap-3">
                      <Avatar src={user?.profile?.avatar} name={user?.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <textarea
                          value={commentDrafts[post._id] || ""}
                          onChange={(event) =>
                            setCommentDrafts((current) => ({
                              ...current,
                              [post._id]: event.target.value,
                            }))
                          }
                          placeholder="Add a question, insight, or feedback…"
                          rows={2}
                          maxLength={1000}
                          className="w-full resize-none rounded-md border border-line bg-surface px-3 py-2 text-[13.5px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-faint focus:border-brand focus:ring-2 focus:ring-brand/15"
                        />
                        <div className="mt-2 flex justify-end">
                          <Button
                            type="submit"
                            size="sm"
                            variant="primary"
                            icon={Send}
                            loading={submittingComments[post._id]}
                            disabled={!commentDrafts[post._id]?.trim()}
                          >
                            Post comment
                          </Button>
                        </div>
                      </div>
                    </form>

                    {commentsLoading[post._id] ? (
                      <div className="flex justify-center py-5">
                        <Loader2 size={20} className="animate-spin text-brand" aria-label="Loading comments" />
                      </div>
                    ) : (
                      <CommentThread
                        comments={commentsByPost[post._id] || []}
                        currentUser={user}
                        postId={post._id}
                        onCommentLike={handleLikeComment}
                        onCommentDelete={handleDeleteComment}
                        onCommentEdit={(comment) => {
                          setEditingComment(comment);
                          setEditCommentContent(comment.content || "");
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {hasMore && (
            <div className="border-t border-line pt-6">
              <Button
                variant="secondary"
                onClick={() => fetchPosts(resourceFilter, page + 1)}
                loading={loadingMore}
              >
                Load more knowledge
              </Button>
            </div>
          )}

          <EcosystemBand competitions={liveCompetitions} circles={topCircles} />
        </>
      )}

      <Modal
        open={Boolean(editingPost)}
        onClose={() => setEditingPost(null)}
        title="Edit contribution"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingPost(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-contribution"
              variant="primary"
              loading={updatingPost}
            >
              Save changes
            </Button>
          </>
        }
      >
        <form id="edit-contribution" onSubmit={handleUpdatePost} className="space-y-4">
          <Field label="Title" htmlFor="edit-title">
            <TextInput
              id="edit-title"
              value={editTitle}
              onChange={(event) => setEditTitle(event.target.value)}
              placeholder="Contribution title"
            />
          </Field>
          <Field label="Explanation" htmlFor="edit-content">
            <TextArea
              id="edit-content"
              value={editContent}
              onChange={(event) => setEditContent(event.target.value)}
              rows={6}
            />
          </Field>
          <Field label="Topics" htmlFor="edit-tags" hint="Comma separated, up to 10">
            <TextInput
              id="edit-tags"
              value={editTagsInput}
              onChange={(event) => setEditTagsInput(event.target.value)}
              placeholder="react, system-design"
            />
          </Field>
        </form>
      </Modal>

      <Modal
        open={Boolean(deletingPostId)}
        onClose={() => setDeletingPostId(null)}
        size="sm"
        title="Delete this contribution?"
        description="This action cannot be undone."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeletingPostId(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeletePost} loading={deletingPost} icon={Trash2}>
              Delete
            </Button>
          </>
        }
      />

      <Modal
        open={Boolean(editingComment)}
        onClose={() => setEditingComment(null)}
        title="Edit comment"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingComment(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-comment"
              variant="primary"
              loading={updatingComment}
            >
              Save changes
            </Button>
          </>
        }
      >
        <form id="edit-comment" onSubmit={handleUpdateComment}>
          <Field label="Comment" htmlFor="edit-comment-body">
            <TextArea
              id="edit-comment-body"
              value={editCommentContent}
              onChange={(event) => setEditCommentContent(event.target.value)}
              rows={4}
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
