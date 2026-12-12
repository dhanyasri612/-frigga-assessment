import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Compass, Loader2, UserPlus, UserCheck, Hash } from 'lucide-react';
import { searchUsers, getSuggestedUsers } from '../../services/userService';
import { getFeedPostsFiltered } from '../../services/postService';
import { followUser, unfollowUser } from '../../services/followService';
import PostCard from '../../components/posts/PostCard';

// ── Helpers ───────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-cyan-100 text-cyan-800',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
];

const POST_TYPE_FILTERS = [
  { id: '', label: 'All' },
  { id: 'thought', label: 'Thoughts' },
  { id: 'note', label: 'Notes' },
  { id: 'quiz', label: 'Quizzes' },
  { id: 'project', label: 'Projects' },
  { id: 'tutorial', label: 'Tutorials' },
  { id: 'motivation', label: 'Motivation' },
];

function avatarColor(name = '') {
  return AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];
}

function getInitials(name = '') {
  return (name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

function Avatar({ src, name, size = 'md' }) {
  const cls = size === 'sm' ? 'h-9 w-9 text-xs' : 'h-11 w-11 text-sm';
  if (src) {
    return <img src={src} alt={name} className={`${cls} rounded-full object-cover shrink-0`} />;
  }
  return (
    <div className={`${cls} rounded-full flex items-center justify-center font-bold shrink-0 ${avatarColor(name)}`}>
      {getInitials(name)}
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Discover() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialQ = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQ);
  const [postTypeFilter, setPostTypeFilter] = useState('');
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [followingIds, setFollowingIds] = useState(new Set());
  const [pendingId, setPendingId] = useState(null);

  // Load data whenever URL param or type filter changes
  useEffect(() => {
    const q = searchParams.get('q') || '';
    setQuery(q);
    loadData(q, postTypeFilter);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.get('q'), postTypeFilter]);

  const loadData = async (q, typeFilter) => {
    setLoading(true);
    try {
      if (q) {
        const [userRes, postRes] = await Promise.allSettled([
          searchUsers(q, 1, 20),
          getFeedPostsFiltered(1, 20, typeFilter, q),
        ]);
        setUsers(
          userRes.status === 'fulfilled'
            ? userRes.value.data?.users || userRes.value.data || []
            : [],
        );
        setPosts(
          postRes.status === 'fulfilled'
            ? postRes.value.data?.posts || []
            : [],
        );
      } else {
        // No query: show suggestions + all/filtered posts
        const [suggRes, postRes] = await Promise.allSettled([
          getSuggestedUsers(1, 8),
          getFeedPostsFiltered(1, 20, typeFilter, ''),
        ]);
        setUsers(
          suggRes.status === 'fulfilled'
            ? suggRes.value.data?.users || suggRes.value.data || []
            : [],
        );
        setPosts(
          postRes.status === 'fulfilled'
            ? postRes.value.data?.posts || []
            : [],
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) {
      setSearchParams({ q });
    } else {
      setSearchParams({});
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

  // Extract unique tags from posts
  const trendingTopics = [
    ...new Set(posts.flatMap((p) => p.tags || [])),
  ].slice(0, 20);

  const currentQ = searchParams.get('q') || '';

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
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, posts, topics..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm outline-none transition focus:border-[#386BFF] focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#386BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition"
        >
          Search
        </button>
      </form>

      {/* Post type filter tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {POST_TYPE_FILTERS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setPostTypeFilter(tab.id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              postTypeFilter === tab.id
                ? 'bg-[#386BFF] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 size={30} className="animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Left: Posts */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-sm font-semibold text-slate-700">
              {currentQ ? `Posts for "${currentQ}"` : 'Recent Posts'}
            </h2>
            {posts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <Compass size={32} className="mx-auto text-slate-300" />
                <p className="mt-3 text-sm text-slate-500">
                  {currentQ
                    ? `No posts found for "${currentQ}".`
                    : 'No posts yet.'}
                </p>
              </div>
            ) : (
              posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  currentUser={null}
                  onLike={() => {}}
                  onSave={() => {}}
                  onDelete={() => {}}
                  onEdit={() => {}}
                  onToggleComments={() => {}}
                  isLiked={false}
                  isSaved={false}
                />
              ))
            )}
          </div>

          {/* Right: People */}
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-slate-700">
              {currentQ ? `People for "${currentQ}"` : 'Suggested People'}
            </h2>
            {users.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center">
                <p className="text-sm text-slate-500">No people found.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {users.map((u) => {
                  const id = u._id || u.id;
                  return (
                    <div
                      key={id}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <button onClick={() => navigate(`/profile/${id}`)}>
                        <Avatar src={u.profile?.avatar} name={u.name} size="sm" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <button
                          onClick={() => navigate(`/profile/${id}`)}
                          className="font-semibold text-slate-900 hover:text-blue-600 transition text-sm text-left truncate block w-full"
                        >
                          {u.name}
                        </button>
                        {u.profile?.bio && (
                          <p className="text-xs text-slate-500 truncate">{u.profile.bio}</p>
                        )}
                      </div>
                      <button
                        onClick={() => toggleFollow(id)}
                        disabled={pendingId === id}
                        className={`shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          followingIds.has(id)
                            ? 'border border-slate-300 text-slate-700 hover:text-red-600'
                            : 'bg-[#386BFF] text-white hover:bg-blue-700'
                        } disabled:opacity-50`}
                      >
                        {followingIds.has(id) ? (
                          <><UserCheck size={13} /> Following</>
                        ) : (
                          <><UserPlus size={13} /> Follow</>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Trending topics */}
            {trendingTopics.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                  <Hash size={14} className="text-[#386BFF]" />
                  Topics
                </h3>
                <div className="flex flex-wrap gap-2">
                  {trendingTopics.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => {
                        setQuery(tag);
                        setSearchParams({ q: tag });
                      }}
                      className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100 transition"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
