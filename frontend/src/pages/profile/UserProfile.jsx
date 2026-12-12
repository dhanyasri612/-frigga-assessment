import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Loader2,
  Users,
  FileText,
  UserPlus,
  UserCheck,
  MapPin,
  GraduationCap,
  Edit2,
} from 'lucide-react';
import { getPublicProfile } from '../../services/userService';
import { getFollowers, getFollowing, followUser, unfollowUser } from '../../services/followService';
import { getFeedPostsFiltered } from '../../services/postService';
import useAuthStore from '../../store/authStore';
import PostCard from '../../components/posts/PostCard';
import toast from 'react-hot-toast';

// ── Helpers ───────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-cyan-100 text-cyan-800',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
];

function avatarColor(name = '') {
  return AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];
}

function getInitials(name = '') {
  return (name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

function ProfileAvatar({ src, name }) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className="h-24 w-24 rounded-full object-cover ring-4 ring-white shrink-0"
      />
    );
  }
  return (
    <div
      className={`h-24 w-24 rounded-full flex items-center justify-center text-2xl font-bold ring-4 ring-white shrink-0 ${avatarColor(name)}`}
    >
      {getInitials(name)}
    </div>
  );
}

function ChipList({ items, colorClass }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span
          key={item}
          className={`rounded-full px-3 py-1 text-xs font-medium ${colorClass}`}
        >
          {item}
        </span>
      ))}
    </div>
  );
}

const POST_TABS = [
  { id: '', label: 'All Posts' },
  { id: 'note', label: 'Notes' },
  { id: 'quiz', label: 'Quizzes' },
  { id: 'project', label: 'Projects' },
  { id: 'tutorial', label: 'Tutorials' },
];

// ── Component ─────────────────────────────────────────────────────────────────

export default function UserProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);
  const currentUserId = currentUser?._id || currentUser?.id;

  const [profile, setProfile] = useState(null);
  const [allPosts, setAllPosts] = useState([]);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [followPending, setFollowPending] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('');

  const isOwnProfile = String(currentUserId) === String(userId);

  useEffect(() => {
    setLoading(true);
    setError('');
    setActiveTab('');
    Promise.allSettled([
      getPublicProfile(userId),
      getFollowers(userId, 1, 1),
      getFollowing(userId, 1, 1),
      getFeedPostsFiltered(1, 50),
    ]).then(([profileRes, followersRes, followingRes, postsRes]) => {
      if (profileRes.status === 'fulfilled') {
        const data =
          profileRes.value.data?.user ||
          profileRes.value.data ||
          profileRes.value;
        setProfile(data);
        setIsFollowing(!!data?.isFollowing);
      } else {
        setError('Unable to load profile.');
      }

      if (followersRes.status === 'fulfilled') {
        setFollowersCount(
          followersRes.value.data?.total ||
            followersRes.value.data?.count ||
            followersRes.value.data?.followersCount ||
            0,
        );
      }
      if (followingRes.status === 'fulfilled') {
        setFollowingCount(
          followingRes.value.data?.total ||
            followingRes.value.data?.count ||
            followingRes.value.data?.followingCount ||
            0,
        );
      }
      if (postsRes.status === 'fulfilled') {
        const fetched = postsRes.value.data?.posts || [];
        const mine = fetched.filter((p) => {
          const aid = p.author?._id || p.author?.id || p.author;
          return String(aid) === String(userId);
        });
        setAllPosts(mine);
      }
    }).finally(() => setLoading(false));
  }, [userId]);

  const handleFollow = async () => {
    if (followPending) return;
    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(userId);
        setIsFollowing(false);
        setFollowersCount((c) => Math.max(0, c - 1));
      } else {
        await followUser(userId);
        setIsFollowing(true);
        setFollowersCount((c) => c + 1);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update follow status.');
    } finally {
      setFollowPending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 size={30} className="animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-600">
        {error || 'Profile not found.'}
      </div>
    );
  }

  const name = profile.name || 'ConnectMinds Member';
  const bio = profile.profile?.bio || '';
  const headline = bio ? bio.split('\n')[0].trim() : 'ConnectMinds Member';
  const interests = profile.profile?.interests || [];
  const skills = profile.profile?.skills || [];
  const learningGoals = profile.profile?.learningGoals || [];
  const location = profile.profile?.location || '';
  const education = profile.profile?.education || '';
  const avatar = profile.profile?.avatar || '';

  const filteredPosts =
    activeTab === '' ? allPosts : allPosts.filter((p) => p.postType === activeTab);

  return (
    <div className="space-y-5">
      {/* Profile card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Cover banner */}
        <div className="h-32 bg-gradient-to-r from-[#101B35] to-[#386BFF]" />

        <div className="px-6 pb-6">
          {/* Avatar + action */}
          <div className="flex items-end justify-between -mt-12 mb-4">
            <div className="relative z-10">
              <ProfileAvatar src={avatar} name={name} />
            </div>
            {isOwnProfile ? (
              <button
                onClick={() => navigate('/settings/profile')}
                className="flex items-center gap-2 rounded-full border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <Edit2 size={14} />
                Edit Profile
              </button>
            ) : (
              <button
                onClick={handleFollow}
                disabled={followPending}
                className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
                  isFollowing
                    ? 'border border-slate-300 text-slate-700 hover:border-red-300 hover:text-red-600'
                    : 'bg-[#386BFF] text-white hover:bg-blue-700'
                } disabled:opacity-50`}
              >
                {followPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : isFollowing ? (
                  <><UserCheck size={14} /> Following</>
                ) : (
                  <><UserPlus size={14} /> Follow</>
                )}
              </button>
            )}
          </div>

          {/* Name + headline */}
          <h1 className="text-xl font-bold text-slate-900">{name}</h1>
          {headline && headline !== 'ConnectMinds Member' && (
            <p className="mt-1 text-sm text-slate-600">{headline}</p>
          )}

          {/* Location / education */}
          <div className="mt-2 flex flex-wrap gap-4">
            {location && (
              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin size={13} /> {location}
              </span>
            )}
            {education && (
              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                <GraduationCap size={13} /> {education}
              </span>
            )}
          </div>

          {/* Stats row */}
          <div className="mt-5 flex items-center gap-6">
            <div className="text-center">
              <p className="text-lg font-bold text-slate-900">{allPosts.length}</p>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <FileText size={12} /> Posts
              </p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-slate-900">{followersCount}</p>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <Users size={12} /> Followers
              </p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-slate-900">{followingCount}</p>
              <p className="text-xs text-slate-500">Following</p>
            </div>
          </div>

          {/* About */}
          {bio && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                About
              </p>
              <p className="text-sm leading-6 text-slate-600 whitespace-pre-wrap">{bio}</p>
            </div>
          )}

          {/* Skills */}
          {skills.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Skills
              </p>
              <ChipList items={skills} colorClass="bg-slate-100 text-slate-700" />
            </div>
          )}

          {/* Interests */}
          {interests.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Interests
              </p>
              <ChipList items={interests} colorClass="bg-blue-50 text-blue-700" />
            </div>
          )}

          {/* Learning goals */}
          {learningGoals.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Learning Goals
              </p>
              <ChipList items={learningGoals} colorClass="bg-cyan-50 text-cyan-700" />
            </div>
          )}
        </div>
      </div>

      {/* Post tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {POST_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              activeTab === tab.id
                ? 'bg-[#386BFF] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Posts */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <FileText size={32} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm text-slate-500">
            {activeTab ? `No ${activeTab} posts yet.` : 'No posts yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              currentUser={currentUser}
              onLike={() => {}}
              onSave={() => {}}
              onDelete={() => {}}
              onEdit={() => {}}
              onToggleComments={() => {}}
              isLiked={false}
              isSaved={false}
            />
          ))}
        </div>
      )}
    </div>
  );
}
