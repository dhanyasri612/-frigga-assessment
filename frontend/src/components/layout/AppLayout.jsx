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
  TrendingUp,
  Sparkles,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import { getSuggestedUsers } from '../../services/userService';
import { followUser, unfollowUser } from '../../services/followService';
import { getFeedPosts } from '../../services/postService';

// ─── helpers ─────────────────────────────────────────────────────────────────

function getInitials(name = '') {
  return (name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

const AVATAR_PALETTE = [
  { bg: 'bg-blue-100', text: 'text-blue-700' },
  { bg: 'bg-cyan-100', text: 'text-cyan-800' },
  { bg: 'bg-violet-100', text: 'text-violet-700' },
  { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  { bg: 'bg-amber-100', text: 'text-amber-700' },
];

function avatarPalette(name = '') {
  return AVATAR_PALETTE[(name?.charCodeAt(0) || 0) % AVATAR_PALETTE.length];
}

function Avatar({ src, name, size = 'md' }) {
  const sizeClass =
    size === 'xs' ? 'h-7 w-7 text-[10px]' :
    size === 'sm' ? 'h-9 w-9 text-xs' :
    size === 'lg' ? 'h-14 w-14 text-base' :
    'h-10 w-10 text-sm';

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClass} rounded-full object-cover shrink-0 ring-2 ring-white`}
      />
    );
  }

  const { bg, text } = avatarPalette(name);
  return (
    <div className={`${sizeClass} rounded-full flex items-center justify-center font-bold shrink-0 ${bg} ${text}`}>
      {getInitials(name)}
    </div>
  );
}

// ─── nav config ───────────────────────────────────────────────────────────────

const NAV_LINKS = [
  { label: 'Home',          path: '/feed',          Icon: Home     },
  { label: 'Discover',      path: '/discover',       Icon: Compass  },
  { label: 'Network',       path: '/network',        Icon: Users    },
  { label: 'Notifications', path: '/notifications',  Icon: Bell     },
  { label: 'Saved',         path: '/saved',          Icon: Bookmark },
];

// ─── SuggestedPeople ──────────────────────────────────────────────────────────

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
        setFollowingIds((prev) => { const n = new Set(prev); n.delete(userId); return n; });
      } else {
        await followUser(userId);
        setFollowingIds((prev) => new Set([...prev, userId]));
      }
    } catch (_) {}
    finally { setPendingId(null); }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm flex justify-center py-8">
        <Loader2 size={18} className="animate-spin text-[#386BFF]" />
      </div>
    );
  }

  if (!users.length) return null;

  return (
    <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-50">
        <Sparkles size={14} className="text-[#386BFF]" />
        <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500">People to follow</h3>
      </div>
      <div className="p-3 space-y-1">
        {users.map((u) => {
          const id = u._id || u.id;
          const isFollowing = followingIds.has(id);
          return (
            <div key={id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-50 transition group">
              <button onClick={() => navigate(`/profile/${id}`)} className="shrink-0">
                <Avatar src={u.profile?.avatar} name={u.name} size="sm" />
              </button>
              <div className="min-w-0 flex-1">
                <button
                  onClick={() => navigate(`/profile/${id}`)}
                  className="block text-sm font-semibold text-[#101B35] hover:text-[#386BFF] transition truncate text-left w-full"
                >
                  {u.name}
                </button>
                {u.profile?.bio && (
                  <p className="text-xs text-slate-400 truncate">{u.profile.bio.split('\n')[0]}</p>
                )}
              </div>
              <button
                onClick={() => toggle(id)}
                disabled={pendingId === id}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition border ${
                  isFollowing
                    ? 'border-slate-200 text-slate-500 hover:border-rose-300 hover:text-rose-500'
                    : 'border-[#386BFF] text-[#386BFF] hover:bg-[#386BFF] hover:text-white'
                } disabled:opacity-40`}
              >
                {pendingId === id ? '…' : isFollowing ? 'Following' : '+ Follow'}
              </button>
            </div>
          );
        })}
      </div>
      <div className="px-4 py-3 border-t border-slate-50">
        <Link
          to="/network"
          className="text-xs font-semibold text-[#386BFF] hover:underline"
        >
          See all suggestions →
        </Link>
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
        posts.forEach((p) => (p.tags || []).forEach((tag) => { freq[tag] = (freq[tag] || 0) + 1; }));
        setTopics(
          Object.entries(freq)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([tag, count]) => ({ tag, count })),
        );
      })
      .catch(() => {});
  }, []);

  if (!topics.length) return null;

  return (
    <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-50">
        <TrendingUp size={14} className="text-[#35D6E8]" />
        <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500">Trending topics</h3>
      </div>
      <div className="p-3">
        {topics.map(({ tag, count }) => (
          <button
            key={tag}
            onClick={() => navigate(`/discover?q=${encodeURIComponent(tag)}`)}
            className="flex items-center justify-between w-full rounded-xl px-3 py-2 hover:bg-slate-50 transition text-left group"
          >
            <span className="text-sm font-medium text-[#101B35] group-hover:text-[#386BFF] transition truncate">
              #{tag}
            </span>
            <span className="shrink-0 ml-2 text-xs text-slate-400">{count} post{count !== 1 ? 's' : ''}</span>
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

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => { setDrawerOpen(false); }, [location.pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) navigate(`/discover?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = () => { clearAuth(); navigate('/login'); };

  const isActive = (path) =>
    path === '/feed'
      ? location.pathname === '/feed'
      : location.pathname.startsWith(path);

  const userId = user?._id || user?.id;
  const userName = user?.name || '';
  const userAvatar = user?.profile?.avatar || '';
  const userBio = user?.profile?.bio || '';
  const userInterests = user?.profile?.interests || [];
  const userSkills = user?.profile?.skills || [];

  // Show right sidebar only on the feed and discover pages
  const showRightSidebar = ['/feed', '/discover'].some((p) => location.pathname.startsWith(p));

  return (
    <div className="min-h-screen bg-[#F4F7FF]">
      {/* ── TOP NAVBAR ───────────────────────────────────────────────────────── */}
      <header className="fixed top-0 inset-x-0 z-50 h-14 bg-white border-b border-slate-100">
        <div className="mx-auto flex h-full max-w-7xl items-center gap-3 px-4 sm:px-6">
          {/* Logo */}
          <Link to="/feed" className="flex items-center gap-2 shrink-0 mr-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#101B35]">
              <img src="/ConnectMinds-logo.svg" alt="ConnectMinds" className="h-5 w-5" />
            </div>
            <span className="hidden sm:block font-bold text-[#101B35] text-sm tracking-tight">
              ConnectMinds
            </span>
          </Link>

          {/* Search — hidden on xs, grows on sm+ */}
          <form onSubmit={handleSearch} className="hidden sm:flex flex-1 max-w-xs lg:max-w-sm">
            <div className="relative w-full">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search knowledge, people, topics…"
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-8 pr-4 text-xs outline-none transition focus:border-[#386BFF] focus:bg-white focus:ring-2 focus:ring-[#386BFF]/10"
              />
            </div>
          </form>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Nav icons — desktop */}
          <nav className="hidden md:flex items-center" aria-label="Main navigation">
            {NAV_LINKS.map(({ label, path, Icon }) => {
              const active = isActive(path);
              return (
                <Link
                  key={path}
                  to={path}
                  title={label}
                  className={`relative flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                    active
                      ? 'text-[#386BFF]'
                      : 'text-slate-500 hover:text-[#101B35] hover:bg-slate-50'
                  }`}
                >
                  <Icon size={19} strokeWidth={active ? 2.5 : 1.75} />
                  <span className="hidden lg:block leading-none">{label}</span>
                  {active && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-6 rounded-full bg-[#386BFF]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Avatar + dropdown */}
          <div className="relative shrink-0 ml-1" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-full p-0.5 hover:ring-2 hover:ring-[#386BFF]/30 transition"
              aria-label="Account menu"
              aria-expanded={dropdownOpen}
            >
              <Avatar src={userAvatar} name={userName} size="xs" />
              <ChevronDown
                size={12}
                className={`hidden sm:block text-slate-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-100 bg-white shadow-lg shadow-slate-200/60 py-2 z-50 overflow-hidden">
                {/* User info */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-50">
                  <Avatar src={userAvatar} name={userName} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#101B35] truncate">{userName}</p>
                    {userBio && (
                      <p className="text-xs text-slate-400 truncate">{userBio.split('\n')[0]}</p>
                    )}
                  </div>
                </div>
                <Link
                  to={`/profile/${userId}`}
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition"
                >
                  <User size={15} className="text-slate-400" />
                  My Profile
                </Link>
                <Link
                  to="/settings/profile"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition"
                >
                  <Settings size={15} className="text-slate-400" />
                  Settings
                </Link>
                <div className="border-t border-slate-50 mt-1" />
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-rose-500 hover:bg-rose-50 transition"
                >
                  <LogOut size={15} />
                  Logout
                </button>
              </div>
            )}
          </div>

          {/* Hamburger — mobile only */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      {/* ── MOBILE BOTTOM NAV ─────────────────────────────────────────────────── */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-100 flex" aria-label="Mobile navigation">
        {NAV_LINKS.map(({ label, path, Icon }) => {
          const active = isActive(path);
          return (
            <Link
              key={path}
              to={path}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition ${
                active ? 'text-[#386BFF]' : 'text-slate-400'
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 1.75} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* ── MOBILE DRAWER ─────────────────────────────────────────────────────── */}
      {drawerOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed top-0 right-0 z-50 h-full w-72 bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#101B35]">
                  <img src="/ConnectMinds-logo.svg" alt="ConnectMinds" className="h-4 w-4" />
                </div>
                <span className="font-bold text-[#101B35] text-sm">ConnectMinds</span>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-xl hover:bg-slate-100 transition">
                <X size={18} />
              </button>
            </div>

            {/* Mobile search */}
            <form onSubmit={handleSearch} className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search…"
                  className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-8 pr-4 text-sm outline-none focus:border-[#386BFF] focus:ring-2 focus:ring-[#386BFF]/10"
                />
              </div>
            </form>

            <div className="p-3 border-b border-slate-100 flex items-center gap-3">
              <Avatar src={userAvatar} name={userName} size="sm" />
              <div className="min-w-0">
                <p className="font-bold text-[#101B35] text-sm truncate">{userName}</p>
                {userBio && <p className="text-xs text-slate-400 truncate">{userBio.split('\n')[0]}</p>}
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
              {NAV_LINKS.map(({ label, path, Icon }) => (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive(path) ? 'bg-[#EEF3FF] text-[#386BFF]' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon size={18} />
                  {label}
                </Link>
              ))}
              <div className="border-t border-slate-100 my-2" />
              <Link
                to={`/profile/${userId}`}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <User size={18} />
                My Profile
              </Link>
              <Link
                to="/settings/profile"
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <Settings size={18} />
                Settings
              </Link>
            </nav>

            <div className="p-4 border-t border-slate-100">
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-500 hover:bg-rose-50 transition"
              >
                <LogOut size={18} />
                Logout
              </button>
            </div>
          </aside>
        </>
      )}

      {/* ── PAGE BODY ─────────────────────────────────────────────────────────── */}
      {/*
        Layout grid strategy:
        - Mobile:   single column, full width, bottom nav provides navigation
        - Tablet:   single column centered, no sidebars
        - lg (1024+): left sidebar (220px) + center (min-w-0 flex-1)
        - xl (1280+): + right sidebar (256px) only on feed/discover
      */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-16 pb-20 md:pb-8">
        <div className={`flex gap-5 ${showRightSidebar ? 'xl:gap-6' : ''}`}>

          {/* ── LEFT SIDEBAR ─── visible lg+ ──────────────────────────────── */}
          <aside className="hidden lg:block w-52 xl:w-56 shrink-0">
            <div className="sticky top-16 pt-5 space-y-4">
              {/* Profile card */}
              <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
                {/* Cover stripe */}
                <div className="h-14 bg-gradient-to-br from-[#101B35] via-[#1a2d5e] to-[#386BFF]" />
                <div className="px-4 pb-4 -mt-7 flex flex-col items-center text-center">
                  <div className="ring-3 ring-white rounded-full">
                    <Avatar src={userAvatar} name={userName} size="lg" />
                  </div>
                  <h2 className="mt-2 font-bold text-[#101B35] text-sm leading-tight">{userName}</h2>
                  {userBio && (
                    <p className="mt-0.5 text-xs text-slate-400 line-clamp-2">
                      {userBio.split('\n')[0]}
                    </p>
                  )}
                  <Link
                    to={`/profile/${userId}`}
                    className="mt-3 text-xs font-semibold text-[#386BFF] hover:underline"
                  >
                    View profile →
                  </Link>
                </div>
              </div>

              {/* Nav links */}
              <nav className="rounded-2xl border border-slate-100 bg-white shadow-sm p-2 space-y-0.5">
                {NAV_LINKS.map(({ label, path, Icon }) => (
                  <Link
                    key={path}
                    to={path}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive(path)
                        ? 'bg-[#EEF3FF] text-[#386BFF]'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-[#101B35]'
                    }`}
                  >
                    <Icon size={16} strokeWidth={isActive(path) ? 2.5 : 2} />
                    {label}
                  </Link>
                ))}
              </nav>

              {/* Interests */}
              {userInterests.length > 0 && (
                <div className="rounded-2xl border border-slate-100 bg-white shadow-sm p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2.5">
                    My Interests
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {userInterests.slice(0, 6).map((interest) => (
                      <span
                        key={interest}
                        className="rounded-full bg-[#EEF3FF] px-2.5 py-0.5 text-xs font-medium text-[#386BFF]"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Skills */}
              {userSkills.length > 0 && (
                <div className="rounded-2xl border border-slate-100 bg-white shadow-sm p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2.5">
                    My Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {userSkills.slice(0, 6).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-600"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* ── CENTER ───────────────────────────────────────────────────────── */}
          <main className="min-w-0 flex-1">
            <div className="pt-5">
              <Outlet />
            </div>
          </main>

          {/* ── RIGHT SIDEBAR ─── visible xl+ only on feed/discover ──────── */}
          {showRightSidebar && (
            <aside className="hidden xl:block w-64 shrink-0">
              <div className="sticky top-16 pt-5 space-y-4">
                <SuggestedPeople />
                <TrendingTopics />
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
