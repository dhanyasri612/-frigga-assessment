import { useState, useEffect, useRef } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Home,
  Compass,
  Users,
  Bell,
  Bookmark,
  Search,
  Menu,
  X,
  LogOut,
  Settings,
  User,
  ChevronDown,
  Loader2,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import { getSuggestedUsers } from '../../services/userService';
import { followUser, unfollowUser } from '../../services/followService';
import { getFeedPosts } from '../../services/postService';

// ─── helpers ────────────────────────────────────────────────────────────────

function getInitials(name = '') {
  return (name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-cyan-100 text-cyan-800',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
];

function avatarColor(name = '') {
  const idx = (name.charCodeAt(0) || 0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[idx];
}

function Avatar({ src, name, size = 'md' }) {
  const sizeClass = size === 'sm' ? 'h-8 w-8 text-xs' : size === 'lg' ? 'h-14 w-14 text-lg' : 'h-10 w-10 text-sm';
  if (src) {
    return <img src={src} alt={name} className={`${sizeClass} rounded-full object-cover shrink-0`} />;
  }
  return (
    <div className={`${sizeClass} rounded-full flex items-center justify-center font-bold shrink-0 ${avatarColor(name)}`}>
      {getInitials(name)}
    </div>
  );
}

// ─── nav links config ────────────────────────────────────────────────────────

const NAV_LINKS = [
  { label: 'Home', path: '/feed', Icon: Home },
  { label: 'Discover', path: '/discover', Icon: Compass },
  { label: 'Network', path: '/network', Icon: Users },
  { label: 'Notifications', path: '/notifications', Icon: Bell },
  { label: 'Saved', path: '/saved', Icon: Bookmark },
];

// ─── SuggestedPeople ─────────────────────────────────────────────────────────

function SuggestedPeople() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [followingIds, setFollowingIds] = useState(new Set());
  const [pendingId, setPendingId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    getSuggestedUsers(1, 4)
      .then((res) => setUsers(res.data?.users || res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggle = async (userId) => {
    if (pendingId) return;
    setPendingId(userId);
    try {
      if (followingIds.has(userId)) {
        await unfollowUser(userId);
        setFollowingIds((prev) => { const next = new Set(prev); next.delete(userId); return next; });
      } else {
        await followUser(userId);
        setFollowingIds((prev) => new Set([...prev, userId]));
      }
    } catch (_) {
      // silent
    } finally {
      setPendingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <Loader2 size={20} className="animate-spin text-blue-600" />
      </div>
    );
  }

  if (!users.length) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-slate-800">People you may know</h3>
      <div className="space-y-3">
        {users.map((u) => {
          const id = u._id || u.id;
          const isFollowing = followingIds.has(id);
          return (
            <div key={id} className="flex items-center gap-3">
              <button onClick={() => navigate(`/profile/${id}`)} className="shrink-0">
                <Avatar src={u.profile?.avatar} name={u.name} size="sm" />
              </button>
              <div className="min-w-0 flex-1">
                <button
                  onClick={() => navigate(`/profile/${id}`)}
                  className="block truncate text-sm font-medium text-slate-800 hover:text-blue-600 text-left w-full"
                >
                  {u.name}
                </button>
                {u.profile?.bio && (
                  <p className="truncate text-xs text-slate-500">{u.profile.bio}</p>
                )}
              </div>
              <button
                onClick={() => toggle(id)}
                disabled={pendingId === id}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  isFollowing
                    ? 'border border-slate-300 text-slate-600 hover:border-red-300 hover:text-red-600'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                } disabled:opacity-50`}
              >
                {pendingId === id ? '...' : isFollowing ? 'Unfollow' : 'Follow'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── TrendingTopics ───────────────────────────────────────────────────────────

function TrendingTopics() {
  const [topics, setTopics] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    getFeedPosts(1, 50)
      .then((res) => {
        const posts = res.data?.posts || [];
        const freq = {};
        posts.forEach((p) => {
          (p.tags || []).forEach((tag) => {
            freq[tag] = (freq[tag] || 0) + 1;
          });
        });
        const sorted = Object.entries(freq)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([tag]) => tag);
        setTopics(sorted);
      })
      .catch(() => {});
  }, []);

  if (!topics.length) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-slate-800">Trending topics</h3>
      <div className="flex flex-wrap gap-2">
        {topics.map((tag) => (
          <button
            key={tag}
            onClick={() => navigate(`/discover?q=${encodeURIComponent(tag)}`)}
            className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition"
          >
            #{tag}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── AppLayout ────────────────────────────────────────────────────────────────

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dropdownRef = useRef(null);

  // close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) navigate(`/discover?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const userId = user?._id || user?.id;
  const userName = user?.name || '';
  const userAvatar = user?.profile?.avatar || '';
  const userBio = user?.profile?.bio || '';
  const userInterests = user?.profile?.interests || [];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ── TOP NAVBAR ── */}
      <header className="fixed top-0 inset-x-0 z-50 h-16 bg-white border-b border-slate-200 shadow-sm">
        <div className="mx-auto flex h-full max-w-screen-xl items-center gap-4 px-4">
          {/* Logo */}
          <Link to="/feed" className="flex items-center gap-2 shrink-0">
            <img
              src="/ConnectMinds-logo.svg"
              alt="ConnectMinds"
              className="h-8 w-8"
            />
            <span className="hidden sm:block font-bold text-slate-900 text-base tracking-tight">
              ConnectMinds
            </span>
          </Link>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex-1 max-w-md mx-auto">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search people, posts, topics..."
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </form>

          {/* Nav icons — desktop */}
          <nav className="hidden md:flex items-center gap-1 shrink-0">
            {NAV_LINKS.map(({ label, path, Icon }) => (
              <Link
                key={path}
                to={path}
                className={`flex flex-col items-center gap-0.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  isActive(path)
                    ? 'text-blue-600 bg-blue-50'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                }`}
              >
                <Icon size={20} />
                <span className="hidden lg:block">{label}</span>
              </Link>
            ))}
          </nav>

          {/* Avatar + dropdown */}
          <div className="relative shrink-0" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-full p-1 hover:bg-slate-100 transition"
              aria-label="Account menu"
            >
              <Avatar src={userAvatar} name={userName} size="sm" />
              <ChevronDown size={14} className="hidden sm:block text-slate-500" />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white shadow-lg py-1 z-50">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-sm font-semibold text-slate-800 truncate">{userName}</p>
                </div>
                <Link
                  to={`/profile/${userId}`}
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition"
                >
                  <User size={16} />
                  My Profile
                </Link>
                <Link
                  to="/settings/profile"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition"
                >
                  <Settings size={16} />
                  Settings
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* Hamburger — mobile */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition shrink-0"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
        </div>
      </header>

      {/* ── MOBILE DRAWER ── */}
      {drawerOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed top-0 left-0 z-50 h-full w-72 bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <img src="/ConnectMinds-logo.svg" alt="ConnectMinds" className="h-7 w-7" />
                <span className="font-bold text-slate-900">ConnectMinds</span>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-2 rounded-lg hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 flex items-center gap-3">
              <Avatar src={userAvatar} name={userName} />
              <div className="min-w-0">
                <p className="font-semibold text-slate-800 truncate">{userName}</p>
                {userBio && <p className="text-xs text-slate-500 truncate">{userBio}</p>}
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_LINKS.map(({ label, path, Icon }) => (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    isActive(path)
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon size={20} />
                  {label}
                </Link>
              ))}
              <Link
                to={`/profile/${userId}`}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  location.pathname.startsWith('/profile')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <User size={20} />
                My Profile
              </Link>
              <Link
                to="/settings/profile"
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive('/settings/profile')
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Settings size={20} />
                Settings
              </Link>
            </nav>

            <div className="p-4 border-t border-slate-100">
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 transition"
              >
                <LogOut size={20} />
                Logout
              </button>
            </div>
          </aside>
        </>
      )}

      {/* ── BODY ── */}
      <div className="mx-auto max-w-screen-xl px-4 pt-20 pb-8">
        <div className="flex gap-6">
          {/* ── LEFT SIDEBAR ── */}
          <aside className="hidden lg:block w-72 shrink-0">
            <div className="sticky top-20 space-y-4">
              {/* Profile summary */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col items-center text-center">
                  <Avatar src={userAvatar} name={userName} size="lg" />
                  <h2 className="mt-3 font-bold text-slate-900">{userName}</h2>
                  {userBio && (
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">{userBio}</p>
                  )}
                  {userInterests.length > 0 && (
                    <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                      {userInterests.slice(0, 5).map((interest) => (
                        <span
                          key={interest}
                          className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                        >
                          {interest}
                        </span>
                      ))}
                    </div>
                  )}
                  <Link
                    to={`/profile/${userId}`}
                    className="mt-3 text-xs font-semibold text-blue-600 hover:text-blue-700 transition"
                  >
                    View profile →
                  </Link>
                </div>
              </div>

              {/* Nav links */}
              <nav className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm space-y-1">
                {NAV_LINKS.map(({ label, path, Icon }) => (
                  <Link
                    key={path}
                    to={path}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive(path)
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon size={18} />
                    {label}
                  </Link>
                ))}
              </nav>
            </div>
          </aside>

          {/* ── CENTER ── */}
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>

          {/* ── RIGHT SIDEBAR ── */}
          <aside className="hidden xl:block w-80 shrink-0">
            <div className="sticky top-20 space-y-4">
              <SuggestedPeople />
              <TrendingTopics />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
