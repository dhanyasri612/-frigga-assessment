import { useState, useEffect } from 'react';
import { Users, Loader2, UserCheck, UserPlus } from 'lucide-react';
import { getSuggestedUsers } from '../../services/userService';
import { getFollowers, getFollowing, followUser, unfollowUser } from '../../services/followService';
import useAuthStore from '../../store/authStore';
import { useNavigate } from 'react-router-dom';

const TABS = ['Suggested', 'Followers', 'Following'];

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

function getInitials(name = '') {
  return (name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function UserAvatar({ src, name, size = 'md' }) {
  const sizeClass = size === 'lg' ? 'h-14 w-14 text-base' : 'h-11 w-11 text-sm';
  if (src) {
    return <img src={src} alt={name} className={`${sizeClass} rounded-full object-cover shrink-0`} />;
  }
  return (
    <div className={`${sizeClass} rounded-full flex items-center justify-center font-bold shrink-0 ${avatarColor(name)}`}>
      {getInitials(name)}
    </div>
  );
}

function UserCard({ user, followingIds, pendingId, onToggle }) {
  const navigate = useNavigate();
  const id = user._id || user.id;
  const isFollowing = followingIds.has(id);

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <button onClick={() => navigate(`/profile/${id}`)}>
        <UserAvatar src={user.profile?.avatar} name={user.name} />
      </button>
      <div className="min-w-0 flex-1">
        <button
          onClick={() => navigate(`/profile/${id}`)}
          className="font-semibold text-slate-900 hover:text-blue-600 transition text-left"
        >
          {user.name}
        </button>
        {user.profile?.bio && (
          <p className="mt-0.5 text-sm text-slate-500 line-clamp-2">{user.profile.bio}</p>
        )}
        {user.profile?.skills?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {user.profile.skills.slice(0, 3).map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>
      <button
        onClick={() => onToggle(id)}
        disabled={pendingId === id}
        className={`shrink-0 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
          isFollowing
            ? 'border border-slate-300 text-slate-700 hover:border-red-300 hover:text-red-600'
            : 'bg-blue-600 text-white hover:bg-blue-700'
        } disabled:opacity-50`}
      >
        {pendingId === id ? (
          <Loader2 size={14} className="animate-spin" />
        ) : isFollowing ? (
          <>
            <UserCheck size={14} />
            Following
          </>
        ) : (
          <>
            <UserPlus size={14} />
            Follow
          </>
        )}
      </button>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <Users size={36} className="mx-auto text-slate-300" />
      <p className="mt-4 text-sm text-slate-500">{message}</p>
    </div>
  );
}

export default function Network() {
  const user = useAuthStore((state) => state.user);
  const userId = user?._id || user?.id;

  const [activeTab, setActiveTab] = useState('Suggested');
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [followingIds, setFollowingIds] = useState(new Set());
  const [pendingId, setPendingId] = useState(null);

  const fetchTabData = async (tab) => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'Suggested') {
        const res = await getSuggestedUsers(1, 20);
        setSuggestedUsers(res.data?.users || res.data || []);
      } else if (tab === 'Followers') {
        const res = await getFollowers(userId, 1, 20);
        setFollowers(res.data?.followers || res.data?.users || res.data || []);
      } else if (tab === 'Following') {
        const res = await getFollowing(userId, 1, 20);
        const list = res.data?.following || res.data?.users || res.data || [];
        setFollowing(list);
        setFollowingIds(new Set(list.map((u) => u._id || u.id)));
      }
    } catch (err) {
      setError('Unable to load users. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) fetchTabData(activeTab);
  }, [activeTab, userId]);

  const handleToggle = async (targetId) => {
    if (pendingId) return;
    setPendingId(targetId);
    try {
      if (followingIds.has(targetId)) {
        await unfollowUser(targetId);
        setFollowingIds((prev) => { const next = new Set(prev); next.delete(targetId); return next; });
      } else {
        await followUser(targetId);
        setFollowingIds((prev) => new Set([...prev, targetId]));
      }
    } catch (_) {
      // silent
    } finally {
      setPendingId(null);
    }
  };

  const currentList =
    activeTab === 'Suggested' ? suggestedUsers :
    activeTab === 'Followers' ? followers :
    following;

  const emptyMessages = {
    Suggested: 'No suggestions right now. Check back later.',
    Followers: 'You have no followers yet.',
    Following: "You're not following anyone yet. Discover people to follow!",
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Network</h1>
        <p className="mt-1 text-sm text-slate-500">Connect with people who share your interests.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
              activeTab === tab
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 size={30} className="animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-600">
          {error}
          <button
            onClick={() => fetchTabData(activeTab)}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : currentList.length === 0 ? (
        <EmptyState message={emptyMessages[activeTab]} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {currentList.map((u) => (
            <UserCard
              key={u._id || u.id}
              user={u}
              followingIds={followingIds}
              pendingId={pendingId}
              onToggle={handleToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}
