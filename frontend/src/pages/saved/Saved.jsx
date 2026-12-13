import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Bookmark, FileEdit, PenSquare, Trash2, Search, Layers } from "lucide-react";
import toast from "react-hot-toast";

import {
  getSavedPosts,
  getDraftPosts,
  togglePostSave,
  togglePostLike,
  deletePost,
} from "../../services/postService";
import useAuthStore from "../../store/authStore";
import PostCard from "../../components/posts/PostCard";
import PageIntro from "../../components/ui/PageIntro";
import SegmentedTabs from "../../components/ui/SegmentedTabs";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import EmptyState from "../../components/ui/EmptyState";
import Chip from "../../components/ui/Chip";
import { ContributionSkeleton, ListSkeleton } from "../../components/ui/Skeleton";
import { formatRelativeTime } from "../../utils/format";

export default function Saved() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const currentUserId = user?._id || user?.id;

  const initialTab = searchParams.get("tab") === "drafts" ? "drafts" : "saved";
  const [tab, setTab] = useState(initialTab);
  const [savedPosts, setSavedPosts] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState("");
  const [draftToDelete, setDraftToDelete] = useState(null);
  const [deletingDraft, setDeletingDraft] = useState(false);

  useEffect(() => {
    Promise.allSettled([getSavedPosts(1, 30), getDraftPosts(1)])
      .then(([savedResult, draftResult]) => {
        if (savedResult.status === "fulfilled") {
          setSavedPosts(savedResult.value.data?.posts || []);
        }
        if (draftResult.status === "fulfilled") {
          setDrafts(draftResult.value.data?.posts || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleTabChange = (next) => {
    setTab(next);
    setSearchParams(next === "drafts" ? { tab: "drafts" } : {});
  };

  const handleUnsave = async (postId) => {
    try {
      await togglePostSave(postId);
      setSavedPosts((previous) => previous.filter((post) => post._id !== postId));
      toast.success("Removed from Library.");
    } catch {
      toast.error("Unable to update Library.");
    }
  };

  const handleLike = async (postId) => {
    try {
      const res = await togglePostLike(postId);
      const result = res.data;
      if (!result) return;
      setSavedPosts((current) =>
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

  const handleDeleteDraft = async () => {
    if (!draftToDelete) return;
    try {
      setDeletingDraft(true);
      await deletePost(draftToDelete);
      setDrafts((previous) => previous.filter((draft) => draft._id !== draftToDelete));
      setDraftToDelete(null);
      toast.success("Draft deleted.");
    } catch {
      toast.error("Unable to delete draft.");
    } finally {
      setDeletingDraft(false);
    }
  };

  const matchesFilter = (post) => {
    if (!filterText.trim()) return true;
    const query = filterText.toLowerCase();
    return (
      (post.title || "").toLowerCase().includes(query) ||
      (post.content || "").toLowerCase().includes(query) ||
      (post.tags || []).some((tag) => tag.toLowerCase().includes(query))
    );
  };

  const visibleSaved = savedPosts.filter(matchesFilter);
  const visibleDrafts = drafts.filter(matchesFilter);

  return (
    <div>
      <PageIntro
        title="Library"
        description="Contributions you saved, and the drafts still in progress."
        actions={
          <Button to="/create" variant="secondary" icon={PenSquare}>
            New contribution
          </Button>
        }
      />

      <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedTabs
          variant="segmented"
          ariaLabel="Library sections"
          value={tab}
          onChange={handleTabChange}
          items={[
            { id: "saved", label: "Saved", count: savedPosts.length },
            { id: "drafts", label: "Drafts", count: drafts.length },
          ]}
        />

        <div className="relative w-full sm:w-64">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filterText}
            onChange={(event) => setFilterText(event.target.value)}
            placeholder="Search your library"
            aria-label="Search your library"
            className="h-9 w-full rounded-md border border-line bg-surface pl-9 pr-3 text-[13px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-faint focus:border-brand focus:ring-2 focus:ring-brand/15"
          />
        </div>
      </div>

      {loading ? (
        tab === "saved" ? (
          <div className="divide-y divide-line">
            <ContributionSkeleton />
            <ContributionSkeleton />
          </div>
        ) : (
          <ListSkeleton rows={3} />
        )
      ) : tab === "saved" ? (
        visibleSaved.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title={savedPosts.length ? "Nothing matches that search" : "No saved resources yet"}
            description={
              savedPosts.length
                ? "Try a different term."
                : "Save a contribution from Home or Explore to keep it here."
            }
            action={
              savedPosts.length ? (
                <Button variant="secondary" onClick={() => setFilterText("")}>
                  Clear search
                </Button>
              ) : (
                <Button to="/feed" variant="secondary">
                  Browse knowledge
                </Button>
              )
            }
          />
        ) : (
          <div className="divide-y divide-line">
            {visibleSaved.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                currentUser={user}
                variant="compact"
                onLike={handleLike}
                onSave={handleUnsave}
                isLiked={(post.likes || []).some(
                  (like) => String(like?._id || like) === String(currentUserId),
                )}
                isSaved
              />
            ))}
          </div>
        )
      ) : visibleDrafts.length === 0 ? (
        <EmptyState
          icon={FileEdit}
          title={drafts.length ? "Nothing matches that search" : "No drafts yet"}
          description={
            drafts.length
              ? "Try a different term."
              : "Save a contribution as a draft in Create and it will wait here."
          }
          action={
            drafts.length ? (
              <Button variant="secondary" onClick={() => setFilterText("")}>
                Clear search
              </Button>
            ) : (
              <Button to="/create" variant="primary" icon={PenSquare}>
                Open Create
              </Button>
            )
          }
        />
      ) : (
        <div className="divide-y divide-line">
          {visibleDrafts.map((draft) => {
            const attachmentCount = (draft.attachments || []).length;
            return (
              <div
                key={draft._id}
                className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip tone="quiet" size="sm">
                      Draft
                    </Chip>
                    <span className="text-[12px] text-ink-faint">
                      Edited {formatRelativeTime(draft.updatedAt || draft.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-[16.5px] font-bold text-ink">
                    {draft.title || "Untitled draft"}
                  </h3>
                  <p className="cm-clamp-2 mt-1 max-w-[70ch] text-[13px] leading-relaxed text-ink-muted">
                    {draft.description || draft.content || "No content yet"}
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] text-ink-faint">
                    <Layers size={12} aria-hidden="true" />
                    {attachmentCount} {attachmentCount === 1 ? "resource" : "resources"}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    to={`/create?draftId=${draft._id}`}
                    variant="secondary"
                    size="sm"
                    icon={PenSquare}
                  >
                    Resume
                  </Button>
                  <button
                    type="button"
                    onClick={() => setDraftToDelete(draft._id)}
                    aria-label="Delete draft"
                    title="Delete draft"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && tab === "saved" && savedPosts.length > 0 && (
        <p className="mt-6 flex items-center gap-2 border-t border-line pt-4 text-[12.5px] text-ink-faint">
          <Link to="/discover" className="font-semibold text-brand transition-opacity hover:opacity-80">
            Find more knowledge to save
          </Link>
        </p>
      )}

      <Modal
        open={Boolean(draftToDelete)}
        onClose={() => setDraftToDelete(null)}
        size="sm"
        title="Delete this draft?"
        description="This action cannot be undone."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDraftToDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteDraft} loading={deletingDraft}>
              Delete draft
            </Button>
          </>
        }
      />
    </div>
  );
}
