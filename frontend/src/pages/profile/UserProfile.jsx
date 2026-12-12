import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, Users, FileText, UserPlus, UserCheck } from 'lucide-react';
import { getPublicProfile } from '../../services/userService';
import { getFollowers, getFollowing, followUser, unfollowUser } from '../../services/followService';
import { getFeedPostsFiltered } from '../../services/postService';
import useAuthStore from '../../store/authStore';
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

function Avatar({ src, name, size = 'md' }) {
  const cls = size === 'xl' ? 'h-20 w-20 text-2xl' : size === 'lg' ? 'h-14 w-14 text-lg' : 'h-10 w-10 text-sm';
  if (src) return <img src={src} alt={name} className={`${cls} rounded-full object-cover shrink-0 ring-4 ring-white`} />;
  return (
    <div className={`${cls} rounded-full flex items-center justify-center font-bold shrink-0 ring-4 ring-white ${avatarColor(name)}`}>
      {getInitials(name)}
    </div>
  );
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function UserProfile() {
  const { userId } = useParams();
  const currentUser = useAuthStore((state) => state.user);
  const currentUserId = currentUser?._id || currentUser?.id;

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [followPending, setFollowPending] = useState(false);
  const [error, setError] = useState('');

  const isOwnProfile = String(currentUserId) === String(userId);

  useEffect(() => {
    setLoading(true);
    setError('');
    Promise.allSettled([
      getPublicProfile(userId),
      getFollowers(userId, 1, 1),
      getFollowing(userId, 1, 1),
      getFeedPostsFiltered(1, 10),
    ]).then(([profileRes, followersRes, followingRes, postsRes]) => {
      if (profileRes.status === 'fulfilled') {
        const data = profileRes.value.data?.user || profileRes.value.data || profileRes.value;
        setProfile(data);
      } else {
        setError('Unable to load profile.');
      }
      if (followersRes.status === 'fulfilled') {
        setFollowersCount(followersRes.value.data?.total || followersRes.value.data?.count || 0);
      }
      if (followingRes.status === 'fulfilled') {
        setFollowingCount(followingRes.value.data?.total || followingRes.value.data?.count || 0);
      }
      if (postsRes.status === 'fulfilled') {
        const allPosts = postsRes.value.data?.posts || [];
        setPosts(allPosts.filter((p) => {
          const authorId = p.author?._id || p.author?.id || p.author;
          return String(authorId) === String(userId);
        }));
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
  const interests = profile.profile?.interests || [];
  const skills = profile.profile?.skills || [];
  const avatar = profile.profile?.avatar || '';

  return (
    <div className="space-y-5">
      {/* Cover + profile card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Cover banner */}
        <div className="h-32 bg-gradient-to-r from-blue-600 to-cyan-500" />

        <div className="px-6 pb-6">
          <div className="flex items-end justify-between -mt-10 mb-4">
            <Avatar src={avatar} name={name} size="xl" />
            {!isOwnProfile && (
              <button
                onClick={handleFollow}
                disabled={followPending}
                className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
                  isFollowing
                    ? 'border border-slate-300 text-slate-700 hover:border-red-300 hover:text-red-600'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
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

          <h1 className="text-xl font-bold text-slate-900">{name}</h1>
          {bio && <p className="mt-1 text-sm text-slate-600">{bio}</p>}

          <div className="mt-4 flex items-center gap-6">
            <div className="text-center">
              <p className="text-lg font-bold text-slate-900">{followersCount}</p>
              <p className="text-xs text-slate-500 flex items-center gap-1"><Users size={12} /> Followers</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-slate-900">{followingCount}</p>
              <p className="text-xs text-slate-500">Following</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-slate-900">{posts.length}</p>
              <p className="text-xs text-slate-500 flex items-center gap-1"><FileText size={12} /> Posts</p>
            </div>
          </div>

          {interests.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Interests</p>
              <div className="flex flex-wrap gap-2">
                {interests.map((i) => (
                  <span key={i} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">{i}</span>
                ))}
              </div>
            </div>
          )}

          {skills.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Skills</p>
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <span key={s} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{s}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Posts */}
      <div>
        <h2 className="mb-3 text-lg font-bold text-slate-900">Posts</h2>
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <FileText size={32} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">No posts yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <article key={post._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs text-slate-400 mb-3">{formatDate(post.createdAt)}</p>
                <p className="text-sm text-slate-700 leading-7 whitespace-pre-wrap">{post.content}</p>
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
        )}
      </div>
    </div>
  );
}
