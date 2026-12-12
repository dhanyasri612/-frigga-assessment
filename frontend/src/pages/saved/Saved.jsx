import { useState, useEffect } from 'react';
import { Bookmark, Loader2 } from 'lucide-react';
import { getSavedPosts, togglePostSave, togglePostLike } from '../../services/postService';
import useAuthStore from '../../store/authStore';
import PostCard from '../../components/posts/PostCard';
import toast from 'react-hot-toast';

export default function Saved() {
  const user = useAuthStore((state) => state.user);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  // All displayed posts are saved by definition; track as Set for PostCard isSaved prop
  const [savedSet, setSavedSet] = useState(new Set());

  useEffect(() => {
    getSavedPosts(1, 20)
      .then((res) => {
        const fetched = res.data?.posts || [];
        setPosts(fetched);
        setSavedSet(new Set(fetched.map((p) => p._id)));
      })
      .catch(() => toast.error('Unable to load saved posts.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (postId) => {
    try {
      await togglePostSave(postId);
      // Unsaving from this page removes it from the list
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      setSavedSet((prev) => { const next = new Set(prev); next.delete(postId); return next; });
      toast.success('Post removed from saved.');
    } catch {
      toast.error('Unable to unsave post.');
    }
  };

  const handleLike = async (postId) => {
    // Provide like toggling even from saved view — optimistic update
    try {
      const envelope = await togglePostLike(postId);
      const result = envelope?.data;
      if (!result || typeof result.isLiked !== 'boolean') return;

      const userId = user?._id ?? user?.id;
      setPosts((current) =>
        current.map((post) => {
          if (post._id !== postId) return post;
          const normalized = (post.likes || []).map((l) =>
            typeof l === 'string' ? l : l?._id?.toString() ?? l?.toString(),
          ).filter(Boolean);
          const updated = result.isLiked
            ? [...new Set([...normalized, String(userId)])]
            : normalized.filter((id) => id !== String(userId));
          return { ...post, likes: updated, likesCount: result.likesCount };
        }),
      );
    } catch {
      toast.error('Unable to update like.');
    }
  };

  const isLikedByMe = (post) => {
    const userId = user?._id ?? user?.id;
    if (!userId || !Array.isArray(post.likes)) return false;
    const str = String(userId);
    return post.likes.some((l) => {
      if (!l) return false;
      const id = typeof l === 'string' ? l : l?._id?.toString() ?? l?.toString();
      return id === str;
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Saved Posts</h1>
        <p className="mt-1 text-sm text-slate-500">Posts you've saved for later.</p>
      </div>

      {loading ? (
        <div className="flex justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 size={30} className="animate-spin text-blue-600" />
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <Bookmark size={36} className="mx-auto text-slate-300" />
          <h3 className="mt-4 font-semibold text-slate-800">No saved posts</h3>
          <p className="mt-2 text-sm text-slate-500">
            Save posts from your feed to read them later.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              currentUser={user}
              onLike={handleLike}
              onSave={handleSave}
              isLiked={isLikedByMe(post)}
              isSaved={savedSet.has(post._id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
