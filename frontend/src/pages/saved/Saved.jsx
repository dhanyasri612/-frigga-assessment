import { useState, useEffect } from 'react';
import { Bookmark, Heart, MessageCircle, Loader2 } from 'lucide-react';
import { getSavedPosts, togglePostSave } from '../../services/postService';
import toast from 'react-hot-toast';

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-cyan-100 text-cyan-800',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
];

function avatarColor(name = '') {
  return AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
}

function getInitials(name = '') {
  return (name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

function Avatar({ src, name }) {
  if (src) return <img src={src} alt={name} className="h-10 w-10 rounded-full object-cover shrink-0" />;
  return (
    <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${avatarColor(name)}`}>
      {getInitials(name)}
    </div>
  );
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function Saved() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unsavingId, setUnsavingId] = useState(null);

  useEffect(() => {
    getSavedPosts(1, 20)
      .then((res) => setPosts(res.data?.posts || []))
      .catch(() => toast.error('Unable to load saved posts.'))
      .finally(() => setLoading(false));
  }, []);

  const handleUnsave = async (postId) => {
    setUnsavingId(postId);
    try {
      await togglePostSave(postId);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      toast.success('Post removed from saved.');
    } catch {
      toast.error('Unable to unsave post.');
    } finally {
      setUnsavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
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
            <article key={post._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar src={post.author?.profile?.avatar} name={post.author?.name} />
                  <div>
                    <p className="font-semibold text-slate-900">{post.author?.name || 'ConnectMinds Member'}</p>
                    <p className="text-xs text-slate-400">{formatDate(post.createdAt)}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleUnsave(post._id)}
                  disabled={unsavingId === post._id}
                  className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-red-300 hover:text-red-600 transition disabled:opacity-50"
                  title="Remove from saved"
                >
                  {unsavingId === post._id ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Bookmark size={13} fill="currentColor" />
                  )}
                  Saved
                </button>
              </div>

              <p className="mt-4 text-sm leading-7 text-slate-700 whitespace-pre-wrap">{post.content}</p>

              {post.tags?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {post.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center gap-5 border-t border-slate-100 pt-4">
                <span className="flex items-center gap-1.5 text-sm text-slate-500">
                  <Heart size={16} />
                  {post.likes?.length || 0}
                </span>
                <span className="flex items-center gap-1.5 text-sm text-slate-500">
                  <MessageCircle size={16} />
                  {post.commentsCount || 0}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
