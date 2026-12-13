import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Users, UserCheck, UserPlus } from "lucide-react";

import { getSuggestedUsers } from "../../services/userService";
import { getFollowers, getFollowing, followUser, unfollowUser } from "../../services/followService";
import useAuthStore from "../../store/authStore";
import Avatar from "../../components/common/Avatar";
import PageIntro from "../../components/ui/PageIntro";
import SegmentedTabs from "../../components/ui/SegmentedTabs";
import Button from "../../components/ui/Button";
import Chip from "../../components/ui/Chip";
import EmptyState from "../../components/ui/EmptyState";
import { ListSkeleton } from "../../components/ui/Skeleton";
import toast from "react-hot-toast";

const TABS = ["Suggested", "Followers", "Following"];

function PersonRow({ person, isFollowing, isPending, onToggle }) {
  const personId = person._id || person.id;

  return (
    <div className="flex items-center gap-3 py-4">
      <Link to={`/profile/${personId}`} className="shrink-0">
        <Avatar src={person.profile?.avatar} name={person.name} size="md" />
      </Link>

      <div className="min-w-0 flex-1">
        <Link
          to={`/profile/${personId}`}
          className="block truncate text-[14px] font-semibold text-ink transition-colors hover:text-brand"
        >
          {person.name}
        </Link>
        {person.profile?.bio && (
          <p className="cm-clamp-2 text-[12.5px] leading-relaxed text-ink-muted">
            {person.profile.bio}
          </p>
        )}
        {person.profile?.skills?.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {person.profile.skills.slice(0, 3).map((skill) => (
              <Chip key={skill} size="sm">
                {skill}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <Button
        size="sm"
        variant={isFollowing ? "secondary" : "primary"}
        icon={isFollowing ? UserCheck : UserPlus}
        loading={isPending}
        onClick={() => onToggle(personId)}
      >
        {isFollowing ? "Following" : "Follow"}
      </Button>
    </div>
  );
}

export default function Network() {
  const user = useAuthStore((state) => state.user);
  const userId = user?._id || user?.id;

  const [activeTab, setActiveTab] = useState("Suggested");
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [followingIds, setFollowingIds] = useState(new Set());
  const [pendingId, setPendingId] = useState(null);

  const fetchTabData = useCallback(async (tab) => {
    setError("");
    setLoading(true);
    try {
      if (tab === "Suggested") {
        const res = await getSuggestedUsers(1, 20);
        const suggestions = res.data?.users || res.data || [];
        const filtered = suggestions.filter(
          (person) => String(person._id || person.id) !== String(userId),
        );
        setSuggestedUsers(filtered);
        setFollowingIds(
          new Set(
            filtered
              .filter((person) => person.isFollowing)
              .map((person) => String(person._id || person.id)),
          ),
        );
      } else if (tab === "Followers") {
        const res = await getFollowers(userId, 1, 20);
        const list = res.data?.followers || res.data?.users || res.data || [];
        setFollowers(list);
        setFollowingIds(
          new Set(
            list
              .filter((person) => person.isFollowing)
              .map((person) => String(person._id || person.id)),
          ),
        );
      } else if (tab === "Following") {
        const res = await getFollowing(userId, 1, 20);
        const list = res.data?.following || res.data?.users || res.data || [];
        setFollowing(list);
        setFollowingIds(
          new Set(list.map((entry) => String(entry._id || entry.id))),
        );
      }
    } catch {
      setError("Unable to load users. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    // Fetching on tab change is the intended use of an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (userId) fetchTabData(activeTab);
  }, [activeTab, userId, fetchTabData]);

  const handleToggle = async (targetId) => {
    if (pendingId) return;
    setPendingId(targetId);
    try {
      if (followingIds.has(targetId)) {
        await unfollowUser(targetId);
        setFollowingIds((previous) => {
          const next = new Set(previous);
          next.delete(targetId);
          return next;
        });
        setFollowing((previous) =>
          previous.filter(
            (person) => String(person._id || person.id) !== String(targetId),
          ),
        );
        setFollowers((previous) =>
          previous.map((person) =>
            String(person._id || person.id) === String(targetId)
              ? { ...person, isFollowing: false }
              : person,
          ),
        );
      } else {
        await followUser(targetId);
        setFollowingIds(
          (previous) => new Set([...previous, String(targetId)]),
        );
        setFollowers((previous) =>
          previous.map((person) =>
            String(person._id || person.id) === String(targetId)
              ? { ...person, isFollowing: true }
              : person,
          ),
        );
      }
    } catch {
      toast.error("Unable to update follow status.");
    } finally {
      setPendingId(null);
    }
  };

  const currentList =
    activeTab === "Suggested" ? suggestedUsers : activeTab === "Followers" ? followers : following;

  const emptyMessages = {
    Suggested: {
      title: "No suggestions right now",
      description: "Contributors appear here as members join and publish.",
    },
    Followers: {
      title: "You have no followers yet",
      description: "Publish a contribution and share it — followers usually follow the work first.",
    },
    Following: {
      title: "You are not following anyone yet",
      description: "Follow contributors from Explore to see their work first.",
    },
  };

  return (
    <div>
      <PageIntro
        title="Network"
        description="Members you follow, and the people following your work."
      />

      <div className="py-5">
        <SegmentedTabs
          ariaLabel="Network sections"
          value={activeTab}
          onChange={setActiveTab}
          items={TABS.map((tab) => ({
            id: tab,
            label: tab,
            count:
              tab === "Suggested"
                ? suggestedUsers.length
                : tab === "Followers"
                  ? followers.length
                  : following.length,
          }))}
        />
      </div>

      {loading ? (
        <ListSkeleton rows={4} />
      ) : error ? (
        <div className="flex flex-wrap items-center gap-3 border-y border-line py-4">
          <p className="text-[13px] text-danger">{error}</p>
          <Button size="sm" variant="secondary" onClick={() => fetchTabData(activeTab)}>
            Retry
          </Button>
        </div>
      ) : currentList.length === 0 ? (
        <EmptyState
          icon={Users}
          title={emptyMessages[activeTab].title}
          description={emptyMessages[activeTab].description}
          action={
            <Button to="/discover" variant="secondary">
              Find people in Explore
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-line">
          {currentList.map((person) => {
            const personId = String(person._id || person.id);
            return (
              <PersonRow
                key={personId}
                person={person}
                isFollowing={followingIds.has(personId)}
                isPending={pendingId === personId}
                onToggle={handleToggle}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
