import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Loader2,
  UserPlus,
  UserCheck,
  MapPin,
  GraduationCap,
  Edit2,
  Award,
  Layers,
  Orbit,
} from "lucide-react";
import toast from "react-hot-toast";

import { getPublicProfile } from "../../services/userService";
import { followUser, unfollowUser } from "../../services/followService";
import { getUserPosts, togglePostLike, togglePostSave } from "../../services/postService";
import { getMyCompetitionHistory } from "../../services/competitionService";
import { listCircles } from "../../services/circleService";
import useAuthStore from "../../store/authStore";
import Avatar from "../../components/common/Avatar";
import PostCard from "../../components/posts/PostCard";
import ResourceAttachmentCard from "../../components/posts/ResourceAttachmentCard";

import SegmentedTabs from "../../components/ui/SegmentedTabs";
import StatRow from "../../components/ui/StatRow";
import Chip from "../../components/ui/Chip";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { ContributionSkeleton } from "../../components/ui/Skeleton";
import { formatCount } from "../../utils/format";

const TAB_ITEMS = (counts) => [
  { id: "knowledge", label: "Contributions", count: counts.posts },
  { id: "resources", label: "Resources", count: counts.resources },
  { id: "circles", label: "Circles", count: counts.circles },
  { id: "achievements", label: "Achievements" },
];

export default function UserProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);
  const currentUserId = currentUser?._id || currentUser?.id;

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [circles, setCircles] = useState([]);
  const [compHistory, setCompHistory] = useState({ attempts: [], created: [] });
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [followPending, setFollowPending] = useState(false);
  const [tab, setTab] = useState("knowledge");

  const isOwnProfile = String(currentUserId) === String(userId);

  useEffect(() => {
    const promises = [
      getPublicProfile(userId),
      getUserPosts(userId, 1),
      listCircles({ mine: isOwnProfile ? "true" : "" }),
    ];
    if (isOwnProfile) {
      promises.push(getMyCompetitionHistory());
    }

    Promise.allSettled(promises)
      .then(([profileResult, postsResult, circlesResult, competitionResult]) => {
        if (profileResult.status === "fulfilled") {
          const data = profileResult.value.data?.user || profileResult.value.data || profileResult.value;
          setProfile(data);
          setIsFollowing(Boolean(data?.isFollowing));
        }
        if (postsResult.status === "fulfilled") {
          setPosts(postsResult.value.data?.posts || []);
        }
        if (circlesResult.status === "fulfilled") {
          setCircles(circlesResult.value.data?.circles || []);
        }
        if (competitionResult && competitionResult.status === "fulfilled") {
          setCompHistory(competitionResult.value.data || { attempts: [], created: [] });
        }
      })
      .finally(() => setLoading(false));
  }, [userId, isOwnProfile]);

  const handleFollow = async () => {
    if (followPending) return;
    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(userId);
        setIsFollowing(false);
        setProfile((current) =>
          current
            ? { ...current, followersCount: Math.max(0, (current.followersCount || 1) - 1) }
            : current,
        );
      } else {
        await followUser(userId);
        setIsFollowing(true);
        setProfile((current) =>
          current ? { ...current, followersCount: (current.followersCount || 0) + 1 } : current,
        );
      }
    } catch {
      toast.error("Unable to update follow status.");
    } finally {
      setFollowPending(false);
    }
  };

  const handleLike = async (postId) => {
    try {
      const res = await togglePostLike(postId);
      const result = res.data;
      if (!result) return;
      setPosts((current) =>
        current.map((post) => {
          if (post._id !== postId) return post;
          const likes = (post.likes || []).map((like) => String(like?._id || like));
          const updated = result.isLiked
            ? [...new Set([...likes, String(currentUserId)])]
            : likes.filter((id) => id !== String(currentUserId));
          return { ...post, likes: updated, likesCount: result.likesCount };
        }),
      );
    } catch {
      toast.error("Unable to like post.");
    }
  };

  const handleSave = async (postId) => {
    try {
      const res = await togglePostSave(postId);
      toast.success(res.data?.isSaved ? "Saved to Library!" : "Removed from Library.");
    } catch {
      toast.error("Unable to save post.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex gap-4">
          <div className="h-20 w-20 animate-pulse rounded-full bg-surface-sunken" />
          <div className="flex-1 space-y-3 pt-2">
            <div className="h-6 w-48 animate-pulse rounded-md bg-surface-sunken" />
            <div className="h-3 w-72 animate-pulse rounded-md bg-surface-sunken" />
            <div className="h-3 w-56 animate-pulse rounded-md bg-surface-sunken" />
          </div>
        </div>
        <div className="flex justify-center py-10">
          <Loader2 size={24} className="animate-spin text-brand" aria-label="Loading profile" />
        </div>
        <ContributionSkeleton />
      </div>
    );
  }

  if (!profile) {
    return (
      <EmptyState
        title="Profile not found"
        description="This member may have left ConnectMinds or the link is incorrect."
        action={
          <Button variant="secondary" onClick={() => navigate("/discover")}>
            Back to Explore
          </Button>
        }
      />
    );
  }

  const allAttachments = posts.flatMap((post) =>
    (post.attachments || []).map((attachment) => ({ ...attachment, _postTitle: post.title })),
  );

  const achievements = [
    {
      title: "Knowledge Publisher",
      desc: "Published at least one structured contribution",
      earned: (profile.postsCount || posts.length) >= 1,
    },
    {
      title: "Resource Curator",
      desc: "Shared three or more learning resources",
      earned: (profile.resourcesCount || allAttachments.length) >= 3,
    },
    {
      title: "Circle Collaborator",
      desc: "Joined a skill-based Circle",
      earned: (profile.circlesCount || 0) >= 1,
    },
    {
      title: "Arena Challenger",
      desc: "Entered a ConnectMinds competition",
      earned: (profile.competitionsCount || compHistory.attempts.length) >= 1,
    },
  ];

  const skills = profile.profile?.skills || [];
  const interests = profile.profile?.interests || [];
  const learningGoals = profile.profile?.learningGoals || [];

  return (
    <div>
      {/* Identity */}
      <section className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <Avatar
            src={profile.profile?.avatar}
            name={profile.name}
            size="xl"
            className="!h-16 !w-16 !text-lg sm:!h-20 sm:!w-20 sm:!text-xl"
          />
          <div className="min-w-0">
            <h1 className="font-display text-[26px] font-extrabold leading-tight text-ink sm:text-[30px]">
              {profile.name}
            </h1>
            {profile.profile?.bio && (
              <p className="cm-clamp-3 mt-1 max-w-[62ch] text-[14px] leading-relaxed text-ink-muted">
                {profile.profile.bio}
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-ink-muted">
              {profile.profile?.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={12} aria-hidden="true" />
                  {profile.profile.location}
                </span>
              )}
              {profile.profile?.education && (
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap size={12} aria-hidden="true" />
                  {profile.profile.education}
                </span>
              )}
              <span>
                <strong className="font-semibold text-ink">
                  {formatCount(profile.followersCount || 0)}
                </strong>{" "}
                followers
              </span>
              <span>
                <strong className="font-semibold text-ink">
                  {formatCount(profile.followingCount || 0)}
                </strong>{" "}
                following
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 gap-2">
          {isOwnProfile ? (
            <Button to="/settings/profile" variant="secondary" icon={Edit2}>
              Edit profile
            </Button>
          ) : (
            <Button
              onClick={handleFollow}
              variant={isFollowing ? "secondary" : "primary"}
              icon={isFollowing ? UserCheck : UserPlus}
              loading={followPending}
            >
              {isFollowing ? "Following" : "Follow"}
            </Button>
          )}
        </div>
      </section>

      <StatRow
        className="mt-0"
        items={[
          { label: "Contributions", value: profile.postsCount ?? posts.length },
          { label: "Resources", value: profile.resourcesCount ?? allAttachments.length },
          { label: "Circles", value: profile.circlesCount ?? 0 },
          { label: "Competitions", value: profile.competitionsCount ?? 0 },
          { label: "Appreciations", value: formatCount(profile.totalLikesReceived ?? 0) },
        ]}
      />

      {/* Skills, interests, goals */}
      <div className="grid gap-6 py-6 sm:grid-cols-3">
        <div>
          <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
            Skills
          </h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {skills.length === 0 ? (
              <p className="text-[13px] text-ink-faint">No skills added yet.</p>
            ) : (
              skills.map((skill) => (
                <Chip key={skill} tone="brand" size="md">
                  {skill}
                </Chip>
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
            Interests
          </h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {interests.length === 0 ? (
              <p className="text-[13px] text-ink-faint">No interests added yet.</p>
            ) : (
              interests.map((interest) => (
                <Chip key={interest} tone="quiet" size="md">
                  {interest}
                </Chip>
              ))
            )}
          </div>
        </div>

        <div>
          <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
            Learning goals
          </h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {learningGoals.length === 0 ? (
              <p className="text-[13px] text-ink-faint">No learning goals set yet.</p>
            ) : (
              learningGoals.map((goal) => (
                <Chip key={goal} tone="accent" size="md">
                  {goal}
                </Chip>
              ))
            )}
          </div>
        </div>
      </div>

      <SegmentedTabs
        ariaLabel="Profile sections"
        value={tab}
        onChange={setTab}
        items={TAB_ITEMS({
          posts: posts.length,
          resources: allAttachments.length,
          circles: circles.length,
        })}
      />

      <div className="pt-2">
        {tab === "knowledge" &&
          (posts.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No contributions published yet"
              description={
                isOwnProfile
                  ? "Your published contributions will appear here."
                  : "This member has not published a contribution yet."
              }
              action={
                isOwnProfile ? (
                  <Button to="/create" variant="primary">
                    Write contribution
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="divide-y divide-line">
              {posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  currentUser={currentUser}
                  variant="compact"
                  onLike={handleLike}
                  onSave={handleSave}
                  isLiked={(post.likes || []).some(
                    (like) => String(like?._id || like) === String(currentUserId),
                  )}
                />
              ))}
            </div>
          ))}

        {tab === "resources" &&
          (allAttachments.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No resources uploaded"
              description="Attachments added to contributions appear here."
            />
          ) : (
            <div className="grid gap-x-8 sm:grid-cols-2">
              {allAttachments.map((attachment, index) => (
                <div key={attachment.id || index} className="border-b border-line">
                  {attachment._postTitle && (
                    <p className="truncate pt-3 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-faint">
                      From {attachment._postTitle}
                    </p>
                  )}
                  <ResourceAttachmentCard attachment={attachment} />
                </div>
              ))}
            </div>
          ))}

        {tab === "circles" &&
          (circles.length === 0 ? (
            <EmptyState
              icon={Orbit}
              title="Not part of any Circle yet"
              description="Join a skill-based Circle to collaborate with other members."
              action={
                <Button to="/circles" variant="primary">
                  Browse Circles
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-line">
              {circles.map((circle) => (
                <Link
                  key={circle._id}
                  to={`/circles/${circle._id}`}
                  className="group flex items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-ink transition-colors group-hover:text-brand">
                      {circle.name}
                    </p>
                    <p className="cm-clamp-2 mt-0.5 text-[12.5px] leading-relaxed text-ink-muted">
                      {circle.description || "Skill-based learning circle"}
                    </p>
                  </div>
                  <span className="shrink-0 text-[12px] text-ink-faint">
                    {circle.memberCount} members
                  </span>
                </Link>
              ))}
            </div>
          ))}

        {tab === "achievements" && (
          <div>
            <div className="divide-y divide-line">
              {achievements.map((achievement) => (
                <div key={achievement.title} className="flex items-start gap-3 py-4">
                  <span
                    className={[
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
                      achievement.earned
                        ? "bg-positive-soft text-positive"
                        : "bg-surface-sunken text-ink-faint",
                    ].join(" ")}
                  >
                    <Award size={17} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[14px] font-semibold text-ink">{achievement.title}</p>
                      <span
                        className={`text-[11.5px] font-semibold ${
                          achievement.earned ? "text-positive" : "text-ink-faint"
                        }`}
                      >
                        {achievement.earned ? "Earned" : "Not yet"}
                      </span>
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-ink-muted">
                      {achievement.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {isOwnProfile && compHistory.attempts.length > 0 && (
              <div className="mt-6">
                <h2 className="border-b border-line pb-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
                  Recent competition results
                </h2>
                <div className="divide-y divide-line">
                  {compHistory.attempts.map((attempt) => (
                    <Link
                      key={attempt._id}
                      to={`/competitions/${attempt.competition?._id || attempt.competition}`}
                      className="group flex items-center justify-between gap-3 py-3"
                    >
                      <span className="truncate text-[13.5px] font-medium text-ink transition-colors group-hover:text-brand">
                        {attempt.competition?.title || "Competition"}
                      </span>
                      <span className="shrink-0 text-[12.5px] font-semibold text-ink-soft">
                        {attempt.score}/{attempt.maxScore}{" "}
                        <span className="font-medium text-ink-faint">({attempt.percentage}%)</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {!isOwnProfile && (
              <p className="mt-4 text-[12.5px] text-ink-faint">
                Competition history is only shown on a member&rsquo;s own My Space.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
