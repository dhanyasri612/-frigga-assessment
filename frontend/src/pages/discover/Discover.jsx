import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Compass, Loader2, UserPlus, UserCheck } from 'lucide-react';
import { searchUsers, getSuggestedUsers } from '../../services/userService';
import { getFeedPostsFiltered } from '../../services/postService';
import { followUser, unfollowUser } from '../../services/followService';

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

function Avatar({ src, name, size = 'md' }) {
  const cls = size === 'sm' ? 'h-9 w-9 text-xs' : 'h-11 w-11 text-sm';
  if (src) return <img src={src} alt={name} className={`${cls} rounded-full object-cover shrink-0`} />;
  return (
    <div className={`${cls} rounded-full flex items-center justify-center font-bold shrink-0 ${avatarColor(name)}`}>
      {getInitials(name)}
    </div>
  );
}

export default function Discover() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialQ = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQ);
  const [activeTab, setActiveTab] = useState('People');
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [followingIds, setFollowingIds] = useState(new Set());
  const [pendingId, setPendingId] = useState(null);
  const [hasSearched, setHasSearched] = useState(!!initialQ);

  // Run search when URL param changes
  useEffect(() => {
    const q = searchParams.get('q') || '';
    setQuery(q);
    if (q) {
      runSearch(q);
      setHasSearched(true);
    }
  }, [searchParams.get('q')]);

  // Load suggestions on mount
  useEffect(() => {
    if (!initialQ) {
      getSuggestedUsers(1, 8)
        .then((res) => setUsers(res.data?.users || res.data || []))
        .catch(() => {});
    }
  }, []);

  const runSearch = async (q) => {
    setLoading(true);
    try {
      const [userRes, postRes] = await Promise.allSettled([
        searchUsers(q, 1, 20),
        getFeedPostsFiltered(1, 20, '', q),
      ]);
      setUsers(userRes.status === 'fulfilled' ? userRes.value.data?.users || userRes.value.data || [] : []);
      setPosts(postRes.status === 'fulfilled' ? postRes.value.data?.posts || [] : []);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) {
      setSearchParams({ q });
      setHasSearched(true);
    }
  };

  const toggleFollow = async (userId) => {
    if (pendingId) return;
    setPendingId(userId);
    try {
      if (followingIds.has(userId)) {
        await unfollowUser(userId);
        setFollowingIds((p) => { const n = new Set(p); n.delete(userId); return n; });
      } else {
        await followUser(userId);
        setFollowingIds((p) => new Set([...p, userId]));
      }
    } catch (_) {}
    finally { setPendingId(null); }
  };

  const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Discover</h1>
        <p className="mt-1 text-sm text-slate-500">Find people, posts, and topics.</p>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, posts, topics..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition"
        >
          Search
        </button>
      </form>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={30} className="animate-spin text-blue-600" />
        </div>
      ) : (
        <>
          {hasSearched && (
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              {['People', 'Posts'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                    activeTab === tab ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  {tab} {tab === 'People' ? `(${users.length})` : `(${posts.length})`}
                </button>
              ))}
            </div>
          )}

          {!hasSearched && (
            <div>
              <h2 className="mb-3 text-sm font-semibold text-slate-700">Suggested people</h2>
              {users.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                  <Compass size={32} className="mx-auto text-slate-300" />
                  <p className="mt-3 text-sm text-slate-500">Search above to find people and posts.</p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {users.map((u) => {
                    const id = u._id || u.id;
                    return (
                      <div key={id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <button onClick={() => navigate(`/profile/${id}`)}>
                          <Avatar src={u.profile?.avatar} name={u.name} />
                        </button>
                        <div className="min-w-0 flex-1">
                          <button onClick={() => navigate(`/profile/${id}`)} className="font-semibold text-slate-900 hover:text-blue-600 transition text-sm text-left">
                            {u.name}
                          </button>
                          {u.profile?.bio && <p className="text-xs text-slate-500 truncate">{u.profile.bio}</p>}
                        </div>
                        <button
                          onClick={() => toggleFollow(id)}
                          disabled={pendingId === id}
                          className={`shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                            followingIds.has(id) ? 'border border-slate-300 text-slate-700 hover:text-red-600' : 'bg-blue-600 text-white hover:bg-blue-700'
                          } disabled:opacity-50`}
                        >
                          {followingIds.has(id) ? <UserCheck size={13} /> : <UserPlus size={13} />}
                          {followingIds.has(id) ? 'Following' : 'Follow'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {hasSearched && activeTab === 'People' && (
            users.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <p className="text-sm text-slate-500">No people found for "{searchParams.get('q')}".</p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {users.map((u) => {
                  const id = u._id || u.id;
                  return (
                    <div key={id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                      <button onClick={() => navigate(`/profile/${id}`)}>
                        <Avatar src={u.profile?.avatar} name={u.name} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <button onClick={() => navigate(`/profile/${id}`)} className="font-semibold text-slate-900 hover:text-blue-600 transition text-sm text-left">
                          {u.name}
                        </button>
                        {u.profile?.bio && <p className="text-xs text-slate-500 truncate">{u.profile.bio}</p>}
                      </div>
                      <button
                        onClick={() => toggleFollow(id)}
                        disabled={pendingId === id}
                        className={`shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          followingIds.has(id) ? 'border border-slate-300 text-slate-700 hover:text-red-600' : 'bg-blue-600 text-white hover:bg-blue-700'
                        } disabled:opacity-50`}
                      >
                        {followingIds.has(id) ? <UserCheck size={13} /> : <UserPlus size={13} />}
                        {followingIds.has(id) ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {hasSearched && activeTab === 'Posts' && (
            posts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <p className="text-sm text-slate-500">No posts found for "{searchParams.get('q')}".</p>
              </div>
            ) : (
              <div className="space-y-3">
                {posts.map((post) => (
                  <article key={post._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-3 mb-3">
                      <Avatar src={post.author?.profile?.avatar} name={post.author?.name} size="sm" />
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{post.author?.name}</p>
                        <p className="text-xs text-slate-400">{formatDate(post.createdAt)}</p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 line-clamp-3">{post.content}</p>
                    {post.tags?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {post.tags.map((tag) => (
                          <span key={tag} className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">#{tag}</span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
