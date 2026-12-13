import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Orbit,
  Users,
  PenSquare,
  Send,
  Plus,
  GitBranch,
  LogOut,
  UserPlus,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getCircleById,
  joinCircle,
  leaveCircle,
  addCircleDiscussion,
  addDiscussionReply,
  addCircleProject,
  inviteCircleMember,
} from "../../services/circleService";
import { togglePostLike, togglePostSave } from "../../services/postService";
import useAuthStore from "../../store/authStore";
import Avatar from "../../components/common/Avatar";
import PostCard from "../../components/posts/PostCard";

import PageIntro from "../../components/ui/PageIntro";
import SegmentedTabs from "../../components/ui/SegmentedTabs";
import Chip from "../../components/ui/Chip";
import Button from "../../components/ui/Button";
import Surface from "../../components/ui/Surface";
import EmptyState from "../../components/ui/EmptyState";
import { Field, TextArea, TextInput } from "../../components/ui/Field";
import { ContributionSkeleton } from "../../components/ui/Skeleton";
import { formatRelativeTime } from "../../utils/format";

export default function CircleDetail() {
  const { id } = useParams();
  const user = useAuthStore((state) => state.user);
  const currentUserId = user?._id || user?.id;

  const [circle, setCircle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("knowledge");

  const [discTitle, setDiscTitle] = useState("");
  const [discContent, setDiscContent] = useState("");
  const [postingDisc, setPostingDisc] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});

  const [projTitle, setProjTitle] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projRepo, setProjRepo] = useState("");
  const [projSkills, setProjSkills] = useState("");
  const [postingProj, setPostingProj] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitingMember, setInvitingMember] = useState(false);

  const loadCircle = useCallback(async () => {
    try {
      const res = await getCircleById(id);
      setCircle(res.data?.circle || null);
    } catch {
      toast.error("Unable to load Circle.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // Fetching on route change is the intended use of an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCircle();
  }, [loadCircle]);

  const handleJoinLeave = async () => {
    try {
      if (circle.isMember) {
        await leaveCircle(id);
        toast.success("Left Circle.");
      } else {
        await joinCircle(id);
        toast.success("Joined Circle!");
      }
      loadCircle();
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed.");
    }
  };

  const handleAddDiscussion = async (event) => {
    event.preventDefault();
    if (!discTitle.trim() || !discContent.trim()) return;
    try {
      setPostingDisc(true);
      await addCircleDiscussion(id, { title: discTitle.trim(), content: discContent.trim() });
      setDiscTitle("");
      setDiscContent("");
      toast.success("Discussion started!");
      loadCircle();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to post discussion.");
    } finally {
      setPostingDisc(false);
    }
  };

  const handleReply = async (event, discussionId) => {
    event.preventDefault();
    const content = replyDrafts[discussionId]?.trim();
    if (!content) return;
    try {
      await addDiscussionReply(id, discussionId, content);
      setReplyDrafts((previous) => ({ ...previous, [discussionId]: "" }));
      loadCircle();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to reply.");
    }
  };

  const handleAddProject = async (event) => {
    event.preventDefault();
    if (!projTitle.trim()) return;
    try {
      setPostingProj(true);
      await addCircleProject(id, {
        title: projTitle.trim(),
        description: projDesc.trim(),
        repoUrl: projRepo.trim(),
        neededSkills: projSkills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean),
      });
      setProjTitle("");
      setProjDesc("");
      setProjRepo("");
      setProjSkills("");
      toast.success("Project added!");
      loadCircle();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to add project.");
    } finally {
      setPostingProj(false);
    }
  };

  const handleInviteMember = async (event) => {
    event.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      setInvitingMember(true);
      await inviteCircleMember(id, inviteEmail.trim());
      setInviteEmail("");
      toast.success("Invitation sent.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to invite member.");
    } finally {
      setInvitingMember(false);
    }
  };

  const handlePostLike = async (postId) => {
    try {
      await togglePostLike(postId);
      loadCircle();
    } catch {
      toast.error("Unable to like post.");
    }
  };

  const handlePostSave = async (postId) => {
    try {
      const res = await togglePostSave(postId);
      toast.success(res.data?.isSaved ? "Saved to Library!" : "Removed from Library.");
    } catch {
      toast.error("Unable to save post.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-52 animate-pulse rounded-md bg-surface-sunken" />
        <div className="h-3 w-80 animate-pulse rounded-md bg-surface-sunken" />
        <ContributionSkeleton />
      </div>
    );
  }

  if (!circle) {
    return (
      <EmptyState
        icon={Orbit}
        title="Circle not found"
        description="It may have been removed, or the link is incorrect."
        action={
          <Button to="/circles" variant="secondary">
            All circles
          </Button>
        }
      />
    );
  }

  return (
    <div>
      <PageIntro
        backTo="/circles"
        backLabel="All circles"
        title={circle.name}
        description={circle.description}
        meta={
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Chip tone="brand" size="sm">
              {circle.category}
            </Chip>
            {circle.matchScore > 0 && (
              <Chip tone="accent" size="sm">
                {circle.matchScore}% profile overlap
              </Chip>
            )}
            <span className="inline-flex items-center gap-1 text-[12px] text-ink-muted">
              <Users size={12} aria-hidden="true" />
              {circle.memberCount} {circle.memberCount === 1 ? "member" : "members"}
            </span>
            {circle.matchReason && (
              <span className="text-[12px] text-ink-faint">{circle.matchReason}</span>
            )}
          </div>
        }
        actions={
          <>
            {circle.isMember && (
              <Button to={`/create?circleId=${circle._id}`} variant="primary" icon={PenSquare}>
                Share knowledge
              </Button>
            )}
            <Button
              onClick={handleJoinLeave}
              variant={circle.isMember ? "secondary" : "primary"}
              icon={circle.isMember ? LogOut : UserPlus}
            >
              {circle.isMember ? "Leave circle" : "Join circle"}
            </Button>
          </>
        }
      />

      {(circle.skills?.length > 0 || circle.interests?.length > 0) && (
        <div className="flex flex-wrap gap-1.5 py-4">
          {(circle.skills || []).map((skill) => (
            <Chip key={`s_${skill}`} tone="brand" size="sm">
              {skill}
            </Chip>
          ))}
          {(circle.interests || []).map((interest) => (
            <Chip key={`i_${interest}`} tone="quiet" size="sm">
              {interest}
            </Chip>
          ))}
        </div>
      )}

      <SegmentedTabs
        className="mt-2"
        ariaLabel="Circle sections"
        value={tab}
        onChange={setTab}
        items={[
          { id: "knowledge", label: "Knowledge", count: circle.posts?.length || 0 },
          { id: "discussions", label: "Discussions", count: circle.discussions?.length || 0 },
          { id: "projects", label: "Projects", count: circle.projects?.length || 0 },
          { id: "members", label: "Members", count: circle.memberCount || 0 },
        ]}
      />

      <div className="pt-2">
        {tab === "knowledge" &&
          (circle.posts?.length ? (
            <div className="divide-y divide-line">
              {circle.posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  currentUser={user}
                  variant="compact"
                  onLike={handlePostLike}
                  onSave={handlePostSave}
                  isLiked={(post.likes || []).some(
                    (like) => String(like?._id || like) === String(currentUserId),
                  )}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={PenSquare}
              title="No knowledge shared in this Circle yet"
              description={
                circle.isMember
                  ? "Publish a contribution and post it to this Circle."
                  : "Join the Circle to start sharing knowledge here."
              }
              action={
                circle.isMember ? (
                  <Button to={`/create?circleId=${circle._id}`} variant="primary" icon={PenSquare}>
                    Share knowledge
                  </Button>
                ) : null
              }
            />
          ))}

        {tab === "discussions" && (
          <div className="space-y-6">
            {circle.isMember && (
              <Surface className="mt-4">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                  Start a discussion
                </h2>
                <form onSubmit={handleAddDiscussion} className="mt-3 space-y-3">
                  <Field label="Title" htmlFor="disc-title">
                    <TextInput
                      id="disc-title"
                      value={discTitle}
                      onChange={(event) => setDiscTitle(event.target.value)}
                      placeholder="What do you want to work through?"
                    />
                  </Field>
                  <Field label="Details" htmlFor="disc-content">
                    <TextArea
                      id="disc-content"
                      rows={3}
                      value={discContent}
                      onChange={(event) => setDiscContent(event.target.value)}
                      placeholder="Ask a question or share an architecture idea"
                    />
                  </Field>
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      icon={Send}
                      loading={postingDisc}
                      disabled={!discTitle.trim() || !discContent.trim()}
                    >
                      Post discussion
                    </Button>
                  </div>
                </form>
              </Surface>
            )}

            {(circle.discussions || []).length === 0 ? (
              <EmptyState
                title="No discussions yet"
                description={
                  circle.isMember
                    ? "Start one above — questions work better than announcements."
                    : "Join the Circle to take part in its discussions."
                }
              />
            ) : (
              <div className="divide-y divide-line">
                {circle.discussions.map((discussion) => (
                  <div key={discussion._id} className="py-5">
                    <div className="flex items-start gap-2.5">
                      <Avatar
                        src={discussion.author?.profile?.avatar}
                        name={discussion.author?.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-ink">{discussion.title}</p>
                        <p className="text-[12px] text-ink-faint">
                          {discussion.author?.name || "Member"}
                          {discussion.createdAt ? ` · ${formatRelativeTime(discussion.createdAt)}` : ""}
                        </p>
                      </div>
                    </div>

                    <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
                      {discussion.content}
                    </p>

                    <div className="mt-3 ml-5 space-y-2 border-l border-line pl-4">
                      {(discussion.replies || []).map((reply) => (
                        <div key={reply._id} className="text-[12.5px] leading-relaxed">
                          <span className="font-semibold text-ink">{reply.author?.name}: </span>
                          <span className="text-ink-soft">{reply.content}</span>
                        </div>
                      ))}

                      {circle.isMember && (
                        <form
                          onSubmit={(event) => handleReply(event, discussion._id)}
                          className="flex gap-2 pt-1"
                        >
                          <input
                            type="text"
                            value={replyDrafts[discussion._id] || ""}
                            onChange={(event) =>
                              setReplyDrafts((previous) => ({
                                ...previous,
                                [discussion._id]: event.target.value,
                              }))
                            }
                            placeholder="Write a reply"
                            aria-label="Write a reply"
                            className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-1.5 text-[12.5px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-faint focus:border-brand focus:ring-2 focus:ring-brand/15"
                          />
                          <Button type="submit" size="sm" variant="secondary" className="!h-8">
                            Reply
                          </Button>
                        </form>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "projects" && (
          <div className="space-y-6">
            {circle.isMember && (
              <Surface className="mt-4">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                  Propose a collaborative project
                </h2>
                <form onSubmit={handleAddProject} className="mt-3 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Project title" htmlFor="proj-title">
                      <TextInput
                        id="proj-title"
                        value={projTitle}
                        onChange={(event) => setProjTitle(event.target.value)}
                        placeholder="Realtime collaboration demo"
                      />
                    </Field>
                    <Field label="Repository" htmlFor="proj-repo">
                      <TextInput
                        id="proj-repo"
                        type="url"
                        value={projRepo}
                        onChange={(event) => setProjRepo(event.target.value)}
                        placeholder="https://github.com/owner/repo"
                      />
                    </Field>
                  </div>
                  <Field label="What collaborators help with" htmlFor="proj-desc">
                    <TextArea
                      id="proj-desc"
                      rows={2}
                      value={projDesc}
                      onChange={(event) => setProjDesc(event.target.value)}
                      placeholder="Goal and the work that is still open"
                    />
                  </Field>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <Field label="Needed skills" htmlFor="proj-skills" className="flex-1">
                      <TextInput
                        id="proj-skills"
                        value={projSkills}
                        onChange={(event) => setProjSkills(event.target.value)}
                        placeholder="React, FastAPI, Docker"
                      />
                    </Field>
                    <Button
                      type="submit"
                      variant="primary"
                      icon={Plus}
                      loading={postingProj}
                      disabled={!projTitle.trim()}
                    >
                      Add project
                    </Button>
                  </div>
                </form>
              </Surface>
            )}

            {(circle.projects || []).length === 0 ? (
              <EmptyState
                title="No collaborative projects yet"
                description="Projects let Circle members divide work and share a repository."
              />
            ) : (
              <div className="divide-y divide-line">
                {circle.projects.map((project) => (
                  <div key={project._id} className="py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-[15px] font-bold text-ink">
                        {project.title}
                      </h3>
                      <span className="text-[11.5px] font-medium capitalize text-ink-muted">
                        {project.status}
                      </span>
                    </div>
                    {project.description && (
                      <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                        {project.description}
                      </p>
                    )}
                    {project.neededSkills?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {project.neededSkills.map((skill) => (
                          <Chip key={skill} size="sm">
                            {skill}
                          </Chip>
                        ))}
                      </div>
                    )}
                    {project.repoUrl && (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand transition-opacity hover:opacity-80"
                      >
                        <GitBranch size={13} aria-hidden="true" />
                        Repository
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "members" && (
          <div>
            {circle.visibility === "private" &&
              ["owner", "moderator"].includes(circle.myRole) && (
                <form
                  onSubmit={handleInviteMember}
                  className="mb-4 flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 sm:flex-row sm:items-end"
                >
                  <Field
                    label="Invite a verified member by email"
                    htmlFor="circle-invite-email"
                    className="min-w-0 flex-1"
                  >
                    <TextInput
                      id="circle-invite-email"
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(event) => setInviteEmail(event.target.value)}
                      placeholder="member@example.com"
                    />
                  </Field>
                  <Button
                    type="submit"
                    variant="primary"
                    icon={UserPlus}
                    loading={invitingMember}
                  >
                    Invite
                  </Button>
                </form>
              )}
            <div className="divide-y divide-line">
            {(circle.members || []).length === 0 ? (
              <EmptyState title="No members yet" description="Members appear here after they join." />
            ) : (
              (circle.members || []).map((member) => {
                const memberUser = member.user || {};
                return (
                  <Link
                    key={memberUser._id || member._id}
                    to={`/profile/${memberUser._id}`}
                    className="group flex items-center gap-3 py-3.5"
                  >
                    <Avatar
                      src={memberUser.profile?.avatar}
                      name={memberUser.name}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-ink transition-colors group-hover:text-brand">
                        {memberUser.name}
                      </p>
                      <p className="truncate text-[12px] capitalize text-ink-muted">
                        {member.role}
                        {(memberUser.profile?.skills || []).length > 0
                          ? ` · ${memberUser.profile.skills.slice(0, 2).join(", ")}`
                          : ""}
                      </p>
                    </div>
                  </Link>
                );
              })
            )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
