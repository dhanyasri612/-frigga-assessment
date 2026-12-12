import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Search,
  Compass,
  Loader2,
  UserPlus,
  UserCheck,
  TrendingUp,
  BookOpen,
  HelpCircle,
  Code2,
  Lightbulb,
  FileText,
  Zap,
  X,
  Users,
} from 'lucide-react';
import { searchUsers, getSuggestedUsers } from '../../services/userService';
import { getFeedPostsFiltered } from '../../services/postService';
import { followUser, unfollowUser } from '../../services/followService';
import PostCard from '../../components/posts/PostCard';
import useAuthStore from '../../store/authStore';
import { togglePostLike, togglePostSave } from '../../services/postService';
import toast from 'react-hot-toast';

// ── Config ────────────────────────────────────────────────────────────────────

const POST_TYPE_FILTERS = [
  { id: '',           label: 'All',         Icon: Compass   },
  { id: 'thought',    label: 'Thoughts',    Icon: Lightbulb },
  { id: 'note',       label: 'Notes',       Icon: FileText  },
  { id: 'quiz',       label: 'Quizzes',     Icon: HelpCircle},
  { id: 'project',    label: 'Projects',    Icon: Code2     },
  { id: 'tutorial',   label: 'Tutorials',   Icon: BookOpen  },
  { id: 'motivation', label: 'Motivation',  Icon: Zap       },
];

const AVATAR_PALETTE = [
  'bg-blue-100 text-blue-700',
  'bg-cyan-100 text-cyan-800',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
];

function avatarColor(name = '') {
  return AVATAR_PALETTE[(name?.charCodeAt(0) || 0) % AVATAR_PALETTE.length];
}

function getInitials(name = '') {
  return (name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

function Avatar({ src, name, size = 'md' }) {
  const cls = size === 'sm' ? 'h-10 w-10 text-xs' : 'h-12 w-12 text-sm';
  if (src) return <img src={src} alt={name} className={`${cls} rounded-full object-cover ring-2 ring-white shrink-0`} />;
  return (
    <div className={`${cls} rounded-full flex items-center justify-center font-bold ring-2 ring-white shrink-0 ${avatarColor(name)}`}>
      {getInitials(name)}
    </div>
  );
}

// ── PersonCard ────────────────────────────────────────────────────────────────

function PersonCard({ user, isFollowing, onToggle, pending }) {
  const navigate = useNavigate();
  const id = user._id || user.id;
  return (
    <div className="rounded-2xl border border-slate-100 bg-white shadow-sm p-4 flex items-center gap-3">
      <button onClick={() => navigate(`/profile/${id}`)} className="shrink-0">
        <Avatar src={user.profile?.avatar} name={user.name} size="sm" />
      </button>
      <div className="min-w-0 flex-1">
        <button
          onClick={() => navigate(`/profile/${id}`)}
          className="block font-bold text-[#101B35] text-sm hover:text-[#386BFF] transition truncate text-left w-full"
        >
          {user.name}
        </button>
        {user.profile?.bio && (
          <p className="text-xs text-slate-400 truncate">{user.profile.bio.split('\n')[0]}</p>
        )}
        {(user.profile?.interests || []).slice(0, 2).length > 0 && (
          <div className="flex gap-1 mt-1 flex-wrap">
            {(user.profile.interests || []).slice(0, 2).map((interest) => (
              <span key={interest} className="rounded-full bg-[#EEF3FF] px-2 py-0.5 text-[10px] font-medium text-[#386BFF]">
                {interest}
              </span>
            ))}
          </div>
        )}
      </div>
      <button
        onClick={() => onToggle(id)}
        disabled={pending}
        className={`shrink-0 flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition border ${
          isFollowing
            ? 'border-slate-200 text-slate-500 hover:border-rose-300 hover:text-rose-500'
            : 'border-[#386BFF] text-[#386BFF] hover:bg-[#386BFF] hover:text-white'
        } disabled:opacity-40`}
      >
        {pending ? (
          <Loader2 size={12} className="animate-spin" />
        ) : isFollowing ? (
          <><UserCheck size={12} /> Following</>
        ) : (
          <><UserPlus size={12} /> Follow</>
        )}
      </button>
    </div>
  );
}

// ── TopicChip ─────────────────────────────────────────────────────────────────

function TopicChip({ tag, count, onClick }) {
  return (
    <button
      onClick={() => onClick(tag)}
      className="flex items-center justify-between rounded-xl border border-slate-100 bg-white hover:border-[#386BFF] hover:bg-[#EEF3FF] transition px-3 py-2 w-full text-left group"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[#386BFF] font-bold text-sm shrink-0">#</span>
        <span className="text-sm font-medium text-[#101B35] group-hover:text-[#386BFF] transition truncate">{tag}</span>
      </div>
      <span className="text-xs text-slate-400 shrink-0 ml-2">{count}</span>
    </button>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Discover() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const inputRef = useRef(null);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [postTypeFilter, setPostTypeFilter] = useState('');
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [followingIds, setFollowingIds] = useState(new Set());
  const [pendingId, setPendingId] = useState(null);
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [savedPosts, setSavedPosts] = useState(new Set());

  // Track which section is active on mobile
  const [mobileTab, setMobileTab] = useState('posts'); // 'posts' | 'people'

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
          searchUsers(q, 1, 12),
          getFeedPostsFiltered(1, 20, typeFilter, q),
        ]);
        setUsers(userRes.status === 'fulfilled' ? userRes.value.data?.users || userRes.value.data || [] : []);
        setPosts(postRes.status === 'fulfilled' ? postRes.value.data?.posts || [] : []);
      } else {
        const [suggRes, postRes] = await Promise.allSettled([
          getSuggestedUsers(1, 8),
          getFeedPostsFiltered(1, 20, typeFilter, ''),
        ]);
        setUsers(suggRes.status === 'fulfilled' ? suggRes.value.data?.users || suggRes.value.data || [] : []);
        setPosts(postRes.status === 'fulfilled' ? postRes.value.data?.posts || [] : []);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    setSearchParams(q ? { q } : {});
  };

  const clearSearch = () => {
    setQuery('');
    setSearchParams({});
    inputRef.current?.focus();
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

  const handleLike = async (postId) => {
    try {
      const envelope = await togglePostLike(postId);
      const result = envelope?.data;
      if (!result || typeof result.isLiked !== 'boolean') return;
      setLikedPosts((prev) => { const n = new Set(prev); result.isLiked ? n.add(postId) : n.delete(postId); return n; });
      setPosts((prev) => prev.map((p) => p._id === postId ? { ...p, likesCount: result.likesCount } : p));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update like.');
    }
  };

  const handleSave = async (postId) => {
    try {
      await togglePostSave(postId);
      setSavedPosts((prev) => { const n = new Set(prev); n.has(postId) ? n.delete(postId) : n.add(postId); return n; });
      toast.success(savedPosts.has(postId) ? 'Post unsaved.' : 'Post saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save post.');
    }
  };

  // Extract topics from posts
  const topicFreq = {};
  posts.forEach((p) => (p.tags || []).forEach((tag) => { topicFreq[tag] = (topicFreq[tag] || 0) + 1; }));
  const trendingTopics = Object.entries(topicFreq).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([tag, count]) => ({ tag, count }));

  const currentQ = searchParams.get('q') || '';

  return (
    <div className="space-y-5">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl bg-gradient-to-br from-[#101B35] to-[#1e3a7a] p-6 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#386BFF]/10 rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Compass size={18} className="text-[#35D6E8]" />
            <span className="text-xs font-semibold uppercase tracking-widest text-[#35D6E8]">Explore</span>
          </div>
          <h1 className="text-2xl font-bold leading-tight mb-1">Discover Knowledge</h1>
          <p className="text-sm text-blue-200/80">Find people, posts, and ideas that spark learning.</p>

          {/* Search */}
          <form onSubmit={handleSearch} className="mt-4 flex gap-2">
            <div className="relative flex-1 min-w-0">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search people, posts, topics…"
                className="w-full rounded-xl border-0 bg-white/95 py-2.5 pl-9 pr-9 text-sm text-[#101B35] outline-none focus:ring-2 focus:ring-[#35D6E8]/50 placeholder:text-slate-400"
              />
              {query && (
                <button type="button" onClick={clearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition">
                  <X size={14} />
                </button>
              )}
            </div>
            <button type="submit"
              className="shrink-0 rounded-xl bg-[#386BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2858E8] transition">
              Search
            </button>
          </form>
        </div>
      </div>

      {/* ── Post type filter chips ──────────────────────────────────────────── */}
      <div className="-mx-1 px-1 overflow-x-auto pb-0.5 scrollbar-none">
        <div className="flex gap-1.5 min-w-max">
          {POST_TYPE_FILTERS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setPostTypeFilter(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition border ${
                postTypeFilter === id
                  ? 'bg-[#386BFF] text-white border-transparent shadow-sm shadow-blue-200'
                  : 'bg-white border-slate-200 text-slate-500 hover:border-[#386BFF] hover:text-[#386BFF]'
              }`}
            >
              <Icon size={12} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Current query label ────────────────────────────────────────────── */}
      {currentQ && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-500">Results for</span>
          <span className="font-bold text-[#101B35]">"{currentQ}"</span>
          <button onClick={clearSearch} className="text-xs text-slate-400 hover:text-rose-500 transition">
            <X size={13} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={28} className="animate-spin text-[#386BFF]" />
        </div>
      ) : (
        <>
          {/* ── Mobile tab switcher ──────────────────────────────────────── */}
          <div className="flex sm:hidden rounded-xl border border-slate-100 bg-white shadow-sm p-1 gap-1">
            {[{ id: 'posts', label: 'Posts', Icon: Compass }, { id: 'people', label: 'People', Icon: Users }].map(({ id, label, Icon }) => (
              <button key={id} onClick={() => setMobileTab(id)}
                className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
                  mobileTab === id ? 'bg-[#EEF3FF] text-[#386BFF]' : 'text-slate-500 hover:bg-slate-50'
                }`}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>

          {/* ── Main content grid ──────────────────────────────────────────── */}
          <div className="grid gap-5 sm:grid-cols-[1fr_280px] lg:grid-cols-[1fr_300px]">

            {/* ── Left: Posts ───────────────────────────────────────────────── */}
            <div className={`space-y-4 ${mobileTab === 'people' ? 'hidden sm:block' : ''}`}>
              {/* Section header */}
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  {currentQ ? `Posts matching "${currentQ}"` : postTypeFilter ? `${postTypeFilter.charAt(0).toUpperCase() + postTypeFilter.slice(1)} posts` : 'Recent Knowledge'}
                </h2>
                <span className="text-xs text-slate-400">{posts.length} result{posts.length !== 1 ? 's' : ''}</span>
              </div>

              {posts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
                  <Compass size={28} className="mx-auto text-slate-300" />
                  <p className="mt-3 font-semibold text-slate-600">
                    {currentQ ? `No posts for "${currentQ}"` : 'No posts yet'}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    {currentQ ? 'Try a different search term or clear the filter.' : 'Be the first to share something!'}
                  </p>
                </div>
              ) : (
                posts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    currentUser={user}
                    onLike={handleLike}
                    onSave={handleSave}
                    onDelete={() => {}}
                    onEdit={() => {}}
                    onToggleComments={() => {}}
                    isLiked={likedPosts.has(post._id)}
                    isSaved={savedPosts.has(post._id)}
                  />
                ))
              )}
            </div>

            {/* ── Right: People + Topics ────────────────────────────────────── */}
            <div className={`space-y-5 ${mobileTab === 'posts' ? 'hidden sm:block' : ''}`}>

              {/* People section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                    {currentQ ? `People matching "${currentQ}"` : 'Suggested People'}
                  </h2>
                  {!currentQ && (
                    <Link to="/network" className="text-xs font-semibold text-[#386BFF] hover:underline">
                      See all
                    </Link>
                  )}
                </div>

                {users.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center">
                    <p className="text-sm text-slate-400">
                      {currentQ ? 'No people found.' : 'No suggestions yet.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {users.map((u) => {
                      const id = u._id || u.id;
                      return (
                        <PersonCard
                          key={id}
                          user={u}
                          isFollowing={followingIds.has(id)}
                          onToggle={toggleFollow}
                          pending={pendingId === id}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Trending topics section */}
              {trendingTopics.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-3">
                    <TrendingUp size={13} className="text-[#35D6E8]" />
                    <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                      Trending Topics
                    </h2>
                  </div>
                  <div className="space-y-1.5">
                    {trendingTopics.map(({ tag, count }) => (
                      <TopicChip
                        key={tag}
                        tag={tag}
                        count={`${count} post${count !== 1 ? 's' : ''}`}
                        onClick={(t) => { setQuery(t); setSearchParams({ q: t }); }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
