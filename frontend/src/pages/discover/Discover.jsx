import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Search,
  X,
  ArrowRight,
  UserPlus,
  UserCheck,
  Users,
  Orbit,
  Trophy,
  Code2,
  Flame,
  Layers,
  Hash,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getExploreOverview,
  getFeedPostsFiltered,
  togglePostLike,
  togglePostSave,
} from "../../services/postService";
import { searchUsers, getSuggestedUsers } from "../../services/userService";
import { followUser, unfollowUser } from "../../services/followService";
import { listCircles } from "../../services/circleService";
import { listCompetitions } from "../../services/competitionService";
import useAuthStore from "../../store/authStore";
import Avatar from "../../components/common/Avatar";
import PostCard from "../../components/posts/PostCard";

import PageIntro, { SectionHeader } from "../../components/ui/PageIntro";
import SegmentedTabs from "../../components/ui/SegmentedTabs";
import Chip from "../../components/ui/Chip";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { ListSkeleton } from "../../components/ui/Skeleton";
import { formatDateRange } from "../../utils/format";

const CATEGORIES = [
  { id: "knowledge", label: "Knowledge" },
  { id: "people", label: "People" },
  { id: "circles", label: "Circles" },
  { id: "competitions", label: "Competitions" },
];

export default function Discover() {
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const currentUserId = user?._id || user?.id;

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("knowledge");

  const [overview, setOverview] = useState({
    trendingPosts: [],
    resourcePosts: [],
    codeAndGithubPosts: [],
    recentPosts: [],
    topics: [],
  });
  const [people, setPeople] = useState([]);
  const [circles, setCircles] = useState([]);
  const [competitions, setCompetitions] = useState([]);

  const [searchPosts, setSearchPosts] = useState([]);
  const [searchPeople, setSearchPeople] = useState([]);
  const [searching, setSearching] = useState(Boolean(searchParams.get("q")));
  const [searchError, setSearchError] = useState("");
  const [searchRetry, setSearchRetry] = useState(0);

  const [followingIds, setFollowingIds] = useState(new Set());
  const [pendingFollowId, setPendingFollowId] = useState(null);

  const activeQuery = searchParams.get("q") || "";

  // Keep the input in step with the URL when a topic chip or the global header
  // search changes ?q=. This is a deliberate URL-to-input sync.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery(activeQuery);
  }, [activeQuery]);

  useEffect(() => {
    Promise.allSettled([
      getExploreOverview(),
      getSuggestedUsers(1, 6),
      listCircles({ page: 1 }),
      listCompetitions({ page: 1 }),
    ])
      .then(([overviewResult, peopleResult, circlesResult, competitionsResult]) => {
        if (overviewResult.status === "fulfilled") {
          setOverview(overviewResult.value.data || {});
        }
        if (peopleResult.status === "fulfilled") {
          const suggested = peopleResult.value.data?.users || peopleResult.value.data || [];
          const filtered = suggested.filter(
            (person) => String(person._id || person.id) !== String(currentUserId),
          );
          setPeople(filtered);
          setFollowingIds(
            new Set(
              filtered
                .filter((person) => person.isFollowing)
                .map((person) => String(person._id || person.id)),
            ),
          );
        }
        if (circlesResult.status === "fulfilled") {
          setCircles((circlesResult.value.data?.circles || []).slice(0, 6));
        }
        if (competitionsResult.status === "fulfilled") {
          setCompetitions((competitionsResult.value.data?.competitions || []).slice(0, 6));
        }
      })
      .finally(() => setLoading(false));
  }, [currentUserId]);

  useEffect(() => {
    if (!activeQuery.trim()) {
      // Clearing results when the query is emptied is the intended use of an effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSearchPosts([]);
      setSearchPeople([]);
      setSearching(false);
      setSearchError("");
      return;
    }
    setSearching(true);
    setSearchError("");
    let active = true;
    Promise.allSettled([
      getFeedPostsFiltered(1, 20, "", activeQuery.trim()),
      searchUsers(activeQuery.trim(), 1, 10),
    ])
      .then(([postsResult, usersResult]) => {
        if (!active) return;
        if (postsResult.status === "rejected" || usersResult.status === "rejected") {
          setSearchError("Some search results could not be loaded.");
        }
        if (postsResult.status === "fulfilled") {
          setSearchPosts(postsResult.value.data?.posts || []);
        }
        if (usersResult.status === "fulfilled") {
          const matches = usersResult.value.data?.users || [];
          const filtered = matches.filter(
            (person) => String(person._id || person.id) !== String(currentUserId),
          );
          setSearchPeople(filtered);
          setFollowingIds((previous) => {
            const next = new Set(previous);
            filtered.forEach((person) => {
              const id = String(person._id || person.id);
              if (person.isFollowing) next.add(id);
              else next.delete(id);
            });
            return next;
          });
        }
      })
      .finally(() => {
        if (active) setSearching(false);
      });
    return () => {
      active = false;
    };
  }, [activeQuery, currentUserId, searchRetry]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const term = query.trim();
    if (term) setSearchParams({ q: term });
    else setSearchParams({});
  };

  const handleFollowToggle = async (targetId) => {
    if (pendingFollowId) return;
    setPendingFollowId(targetId);
    try {
      if (followingIds.has(String(targetId))) {
        await unfollowUser(targetId);
        setFollowingIds((previous) => {
          const next = new Set(previous);
          next.delete(String(targetId));
          return next;
        });
      } else {
        await followUser(targetId);
        setFollowingIds(
          (previous) => new Set([...previous, String(targetId)]),
        );
      }
    } catch {
      toast.error("Unable to update follow status.");
    } finally {
      setPendingFollowId(null);
    }
  };

  const handleLike = async (postId) => {
    try {
      await togglePostLike(postId);
      const updater = (list) =>
        list.map((post) => {
          if (post._id !== postId) return post;
          const likes = (post.likes || []).map((like) => String(like?._id || like));
          const has = likes.includes(String(currentUserId));
          const next = has
            ? likes.filter((id) => id !== String(currentUserId))
            : [...likes, String(currentUserId)];
          return { ...post, likes: next, likesCount: next.length };
        });

      setOverview((previous) => ({
        ...previous,
        trendingPosts: updater(previous.trendingPosts || []),
        resourcePosts: updater(previous.resourcePosts || []),
        codeAndGithubPosts: updater(previous.codeAndGithubPosts || []),
      }));
      setSearchPosts((previous) => updater(previous));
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

  const renderPosts = (posts) => (
    <div className="divide-y divide-line">
      {posts.map((post) => (
        <PostCard
          key={post._id}
          post={post}
          currentUser={user}
          variant="compact"
          onLike={handleLike}
          onSave={handleSave}
          isLiked={(post.likes || []).some(
            (like) => String(like?._id || like) === String(currentUserId),
          )}
        />
      ))}
    </div>
  );

  const renderPeople = (list) => (
    <div className="divide-y divide-line">
      {list.map((person) => {
        const personId = String(person._id || person.id);
        const isFollowing = followingIds.has(personId);
        return (
          <div key={personId} className="flex items-center gap-3 py-4">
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
              <p className="truncate text-[12.5px] text-ink-muted">
                {(person.profile?.skills || []).slice(0, 3).join(" · ") ||
                  person.profile?.bio?.split("\n")[0] ||
                  "ConnectMinds member"}
              </p>
            </div>
            <Button
              size="sm"
              variant={isFollowing ? "secondary" : "primary"}
              icon={isFollowing ? UserCheck : UserPlus}
              loading={pendingFollowId === personId}
              onClick={() => handleFollowToggle(personId)}
            >
              {isFollowing ? "Following" : "Follow"}
            </Button>
          </div>
        );
      })}
    </div>
  );

  const renderCircles = (list) => (
    <div className="divide-y divide-line">
      {list.map((circle) => (
        <Link
          key={circle._id}
          to={`/circles/${circle._id}`}
          className="group flex items-start justify-between gap-4 py-4"
        >
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-ink transition-colors group-hover:text-brand">
              {circle.name}
            </p>
            <p className="cm-clamp-2 mt-0.5 max-w-[62ch] text-[12.5px] leading-relaxed text-ink-muted">
              {circle.description || "Skill-based learning circle"}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {(circle.skills || []).slice(0, 3).map((skill) => (
                <Chip key={skill} size="sm">
                  {skill}
                </Chip>
              ))}
              <span className="text-[11.5px] text-ink-faint">
                {circle.memberCount} members
              </span>
            </div>
          </div>
          <ArrowRight
            size={15}
            className="mt-1 shrink-0 text-ink-faint transition-colors group-hover:text-brand"
            aria-hidden="true"
          />
        </Link>
      ))}
    </div>
  );

  const renderCompetitions = (list) => (
    <div className="divide-y divide-line">
      {list.map((competition) => {
        const dates = formatDateRange(competition.startsAt, competition.endsAt);
        return (
          <Link
            key={competition._id}
            to={`/competitions/${competition._id}`}
            className="group flex items-start justify-between gap-4 py-4"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-faint">
                  {competition.type}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium capitalize text-ink-muted">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      competition.phase === "live"
                        ? "bg-positive"
                        : competition.phase === "upcoming"
                          ? "bg-warning"
                          : "bg-ink-faint"
                    }`}
                  />
                  {competition.phase}
                </span>
              </div>
              <p className="mt-1 truncate text-[14px] font-semibold text-ink transition-colors group-hover:text-brand">
                {competition.title}
              </p>
              <p className="mt-0.5 text-[12px] text-ink-faint">
                {[
                  `${competition.questionCount ?? 0} questions`,
                  competition.durationMinutes ? `${competition.durationMinutes}m` : null,
                  `${competition.participantCount ?? 0} joined`,
                  dates,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <ArrowRight
              size={15}
              className="mt-1 shrink-0 text-ink-faint transition-colors group-hover:text-brand"
              aria-hidden="true"
            />
          </Link>
        );
      })}
    </div>
  );

  return (
    <div>
      <PageIntro
        title="Explore"
        description="Find knowledge, contributors, Circles and competitions across ConnectMinds."
      />

      <form onSubmit={handleSearchSubmit} role="search" className="py-5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search topics, resources, people"
              aria-label="Search ConnectMinds"
              className="h-11 w-full rounded-md border border-line bg-surface pl-10 pr-10 text-[14px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-faint focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSearchParams({});
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-faint transition-colors hover:text-ink"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>
          <Button type="submit" variant="primary">
            Search
          </Button>
        </div>
      </form>

      {activeQuery ? (
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
            <h2 className="font-display text-[17px] font-bold text-ink">
              Results for &ldquo;{activeQuery}&rdquo;
            </h2>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSearchParams({});
              }}
              className="text-[12.5px] font-semibold text-brand transition-opacity hover:opacity-80"
            >
              Clear search
            </button>
          </div>

          {searching ? (
            <ListSkeleton rows={4} />
          ) : (
            <div className="mt-5 space-y-8">
              {searchError && (
                <div className="flex flex-wrap items-center gap-3" role="alert">
                  <p className="text-[13px] text-danger">{searchError}</p>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setSearchRetry((count) => count + 1)}
                  >
                    Retry
                  </Button>
                </div>
              )}
              <section>
                <SectionHeader title="People" count={searchPeople.length} />
                {searchPeople.length === 0 ? (
                  <p className="py-4 text-[13px] text-ink-muted">No members match this search.</p>
                ) : (
                  renderPeople(searchPeople)
                )}
              </section>

              <section>
                <SectionHeader title="Knowledge" count={searchPosts.length} />
                {searchPosts.length === 0 ? (
                  <p className="py-4 text-[13px] text-ink-muted">No matching knowledge found.</p>
                ) : (
                  renderPosts(searchPosts)
                )}
              </section>
            </div>
          )}
        </div>
      ) : (
        <>
          <SegmentedTabs
            ariaLabel="Discovery categories"
            value={category}
            onChange={setCategory}
            items={CATEGORIES.map((item) => ({
              ...item,
              count:
                item.id === "people"
                  ? people.length
                  : item.id === "circles"
                    ? circles.length
                    : item.id === "competitions"
                      ? competitions.length
                      : undefined,
            }))}
          />

          {loading ? (
            <ListSkeleton rows={5} />
          ) : category === "knowledge" ? (
            <div className="space-y-9 pt-6">
              {(overview.topics || []).length > 0 && (
                <section>
                  <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                    <Hash size={15} className="text-ink-muted" aria-hidden="true" />
                    Topics
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {overview.topics.slice(0, 12).map(({ tag, count }) => (
                      <Chip
                        key={tag}
                        tone="quiet"
                        size="md"
                        onClick={() => setSearchParams({ q: tag })}
                        title={`${count} contributions`}
                      >
                        {tag}
                        <span className="ml-1.5 text-ink-faint">{count}</span>
                      </Chip>
                    ))}
                  </div>
                </section>
              )}

              {(overview.trendingPosts || []).length > 0 && (
                <section>
                  <SectionHeader
                    title={
                      <span className="inline-flex items-center gap-2">
                        <Flame size={15} className="text-ink-muted" aria-hidden="true" />
                        Trending knowledge
                      </span>
                    }
                  />
                  {renderPosts(overview.trendingPosts.slice(0, 4))}
                </section>
              )}

              {(overview.codeAndGithubPosts || []).length > 0 && (
                <section>
                  <SectionHeader
                    title={
                      <span className="inline-flex items-center gap-2">
                        <Code2 size={15} className="text-ink-muted" aria-hidden="true" />
                        Shared code and repositories
                      </span>
                    }
                  />
                  {renderPosts(overview.codeAndGithubPosts.slice(0, 3))}
                </section>
              )}

              {(overview.resourcePosts || []).length > 0 && (
                <section>
                  <SectionHeader
                    title={
                      <span className="inline-flex items-center gap-2">
                        <Layers size={15} className="text-ink-muted" aria-hidden="true" />
                        Recently published resources
                      </span>
                    }
                  />
                  {renderPosts(overview.resourcePosts.slice(0, 3))}
                </section>
              )}

              {!(overview.trendingPosts || []).length &&
                !(overview.codeAndGithubPosts || []).length &&
                !(overview.resourcePosts || []).length && (
                  <EmptyState
                    icon={Layers}
                    title="Nothing published yet"
                    description="Once members publish contributions, the most useful ones appear here."
                    action={
                      <Button to="/create" variant="primary">
                        Write the first contribution
                      </Button>
                    }
                  />
                )}
            </div>
          ) : category === "people" ? (
            <div className="pt-4">
              {people.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No suggestions right now"
                  description="Contributors appear here as members join and publish."
                />
              ) : (
                renderPeople(people)
              )}
            </div>
          ) : category === "circles" ? (
            <div className="pt-4">
              {circles.length === 0 ? (
                <EmptyState
                  icon={Orbit}
                  title="No Circles yet"
                  description="Circles are where members learn a skill together."
                  action={
                    <Button to="/circles" variant="primary">
                      Browse Circles
                    </Button>
                  }
                />
              ) : (
                renderCircles(circles)
              )}
            </div>
          ) : (
            <div className="pt-4">
              {competitions.length === 0 ? (
                <EmptyState
                  icon={Trophy}
                  title="No competitions scheduled"
                  description="Host a quiz or a coding challenge for the community."
                  action={
                    <Button to="/competitions/create" variant="primary">
                      Host competition
                    </Button>
                  }
                />
              ) : (
                renderCompetitions(competitions)
              )}
            </div>
          )}

        </>
      )}
    </div>
  );
}
