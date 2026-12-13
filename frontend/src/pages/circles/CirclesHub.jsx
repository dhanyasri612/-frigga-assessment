import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Orbit, Plus, Search, Users, ChevronDown, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";

import {
  listCircles,
  createCircle,
  joinCircle,
  getCircleInvitations,
  respondToCircleInvitation,
} from "../../services/circleService";
import PageIntro from "../../components/ui/PageIntro";
import SegmentedTabs from "../../components/ui/SegmentedTabs";
import Menu from "../../components/ui/Menu";
import Chip from "../../components/ui/Chip";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import EmptyState from "../../components/ui/EmptyState";
import { Field, SelectInput, TextArea, TextInput } from "../../components/ui/Field";
import { ListSkeleton } from "../../components/ui/Skeleton";

const CATEGORIES = [
  "All",
  "Frontend",
  "Full Stack",
  "AI & ML",
  "DSA & Algorithms",
  "Open Source",
  "Cloud & DevOps",
  "General",
];

export default function CirclesHub() {
  const navigate = useNavigate();
  const [circles, setCircles] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [respondingTo, setRespondingTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [mineOnly, setMineOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formCategory, setFormCategory] = useState("Full Stack");
  const [visibility, setVisibility] = useState("public");
  const [skillsInput, setSkillsInput] = useState("");
  const [interestsInput, setInterestsInput] = useState("");
  const [goalsInput, setGoalsInput] = useState("");
  const [creating, setCreating] = useState(false);
  const searchRef = useRef(search);

  useEffect(() => {
    searchRef.current = search;
  }, [search]);

  const loadCircles = useCallback(async () => {
    try {
      const [circlesRes, invitationsRes] = await Promise.all([
        listCircles({
          category: category === "All" ? "" : category,
          mine: mineOnly ? "true" : "",
          search: searchRef.current,
        }),
        getCircleInvitations(),
      ]);
      setCircles(circlesRes.data?.circles || []);
      setInvitations(invitationsRes.data?.invitations || []);
    } catch {
      toast.error("Unable to load Circles.");
    } finally {
      setLoading(false);
    }
  }, [category, mineOnly]);

  useEffect(() => {
    // Fetching when the filter changes is the intended use of an effect.
    loadCircles();
  }, [loadCircles]);

  const handleJoin = async (circleId) => {
    try {
      await joinCircle(circleId);
      setCircles((previous) =>
        previous.map((circle) =>
          circle._id === circleId
            ? { ...circle, isMember: true, memberCount: (circle.memberCount || 0) + 1 }
            : circle,
        ),
      );
      toast.success("Joined Circle!");
    } catch {
      toast.error("Unable to join Circle.");
    }
  };

  const handleInvitationResponse = async (circleId, decision) => {
    try {
      setRespondingTo(circleId);
      await respondToCircleInvitation(circleId, decision);
      setInvitations((previous) =>
        previous.filter((invitation) => invitation.circle._id !== circleId),
      );
      if (decision === "accept") {
        toast.success("Invitation accepted.");
        navigate(`/circles/${circleId}`);
      } else {
        toast.success("Invitation declined.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update invitation.");
    } finally {
      setRespondingTo("");
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (name.trim().length < 3) {
      toast.error("Circle name must be at least 3 characters.");
      return;
    }
    const split = (value) =>
      value
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean);

    try {
      setCreating(true);
      await createCircle({
        name: name.trim(),
        description: description.trim(),
        category: formCategory,
        visibility,
        skills: split(skillsInput),
        interests: split(interestsInput),
        goals: split(goalsInput),
      });
      toast.success("Circle created!");
      setCreateOpen(false);
      setName("");
      setDescription("");
      setVisibility("public");
      setSkillsInput("");
      setInterestsInput("");
      setGoalsInput("");
      loadCircles();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to create Circle.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <PageIntro
        title="Circles"
        description="Skill-based communities where members learn, discuss and build together."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setCreateOpen(true)}>
            Create circle
          </Button>
        }
      />

      <div className="flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedTabs
            variant="segmented"
            ariaLabel="Circle scope"
            value={mineOnly ? "mine" : "all"}
            onChange={(value) => setMineOnly(value === "mine")}
            items={[
              { id: "all", label: "Recommended and all" },
              { id: "mine", label: "My circles" },
            ]}
          />

          <Menu
            align="start"
            width="min-w-[12rem]"
            label="Filter by category"
            items={CATEGORIES.map((entry) => ({
              id: entry,
              label: entry,
              selected: entry === category,
              onSelect: () => setCategory(entry),
            }))}
            trigger={
              <button
                type="button"
                className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-line-strong"
              >
                {category === "All" ? "All categories" : category}
                <ChevronDown size={14} className="text-ink-muted" aria-hidden="true" />
              </button>
            }
          />
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            loadCircles();
          }}
          className="flex w-full gap-2 sm:w-auto"
        >
          <div className="relative min-w-0 flex-1 sm:w-64">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search skills or group name"
              aria-label="Search circles"
              className="h-9 w-full rounded-md border border-line bg-surface pl-9 pr-3 text-[13px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-faint focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <Button type="submit" size="sm" variant="secondary" className="!h-9">
            Search
          </Button>
        </form>
      </div>

      {invitations.length > 0 && (
        <section className="mb-6 rounded-lg border border-line bg-surface px-4">
          <div className="border-b border-line py-3">
            <h2 className="text-[14px] font-bold text-ink">Private Circle invitations</h2>
          </div>
          <div className="divide-y divide-line">
            {invitations.map((invitation) => (
              <div
                key={invitation._id}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{invitation.circle.name}</p>
                  <p className="text-[12.5px] text-ink-muted">
                    Invited by {invitation.invitedBy?.name || "a Circle moderator"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={respondingTo === invitation.circle._id}
                    onClick={() =>
                      handleInvitationResponse(invitation.circle._id, "decline")
                    }
                  >
                    Decline
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={respondingTo === invitation.circle._id}
                    onClick={() =>
                      handleInvitationResponse(invitation.circle._id, "accept")
                    }
                  >
                    Accept
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <ListSkeleton rows={4} />
      ) : circles.length === 0 ? (
        <EmptyState
          icon={Orbit}
          title="No Circles found"
          description={
            mineOnly
              ? "You have not joined a Circle yet. Browse the recommended ones."
              : "Start a skill-based Circle and invite peers to collaborate."
          }
          action={
            mineOnly || category !== "All" || search ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setMineOnly(false);
                  setCategory("All");
                  setSearch("");
                  loadCircles();
                }}
              >
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="divide-y divide-line">
          {circles.map((circle) => (
            <div key={circle._id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between">
              <Link
                to={`/circles/${circle._id}`}
                className="group min-w-0 flex-1 rounded-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-faint">
                    {circle.category}
                  </span>
                  {circle.matchScore > 0 && (
                    <Chip tone="accent" size="sm">
                      {circle.matchScore}% overlap
                    </Chip>
                  )}
                </div>

                <h2 className="mt-1 font-display text-[17px] font-bold text-ink transition-colors group-hover:text-brand">
                  {circle.name}
                </h2>
                <p className="cm-clamp-2 mt-1 max-w-[68ch] text-[13px] leading-relaxed text-ink-muted">
                  {circle.description || "Collaborative skill-building circle."}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {(circle.skills || []).slice(0, 4).map((skill) => (
                    <Chip key={skill} size="sm">
                      {skill}
                    </Chip>
                  ))}
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-faint">
                    <Users size={11} aria-hidden="true" />
                    {circle.memberCount} {circle.memberCount === 1 ? "member" : "members"}
                  </span>
                </div>
              </Link>

              <div className="flex shrink-0 items-center gap-2">
                {circle.isMember ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate(`/circles/${circle._id}`)}
                  >
                    View circle
                    <ArrowRight size={13} aria-hidden="true" />
                  </Button>
                ) : (
                  <Button size="sm" variant="primary" onClick={() => handleJoin(circle._id)}>
                    Join circle
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a Circle"
        description="Members join for the skill, the purpose and the goals you set here."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-circle"
              variant="primary"
              loading={creating}
            >
              Create circle
            </Button>
          </>
        }
      >
        <form id="create-circle" onSubmit={handleCreate} className="space-y-4">
          <Field label="Name" htmlFor="circle-name" required>
            <TextInput
              id="circle-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="React and TypeScript builders"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="circle-category">
              <SelectInput
                id="circle-category"
                value={formCategory}
                onChange={(event) => setFormCategory(event.target.value)}
              >
                {CATEGORIES.filter((entry) => entry !== "All").map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field
              label="Visibility"
              htmlFor="circle-visibility"
              hint={
                visibility === "private"
                  ? "Private Circles are accessible to invited members only."
                  : "Public Circles can be discovered and joined by members."
              }
            >
              <SelectInput
                id="circle-visibility"
                value={visibility}
                onChange={(event) => setVisibility(event.target.value)}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </SelectInput>
            </Field>
          </div>

          <Field
            label="Learning goals"
            htmlFor="circle-goals"
            hint="Comma separated, up to 8"
          >
            <TextInput
              id="circle-goals"
              value={goalsInput}
              onChange={(event) => setGoalsInput(event.target.value)}
              placeholder="Build a SaaS, contribute to open source"
            />
          </Field>

          <Field label="Purpose" htmlFor="circle-description">
            <TextArea
              id="circle-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What members learn and build together"
            />
          </Field>

          <Field label="Skills" htmlFor="circle-skills" hint="Comma separated, up to 12">
            <TextInput
              id="circle-skills"
              value={skillsInput}
              onChange={(event) => setSkillsInput(event.target.value)}
              placeholder="React, TypeScript, Node.js"
            />
          </Field>

          <Field label="Interests" htmlFor="circle-interests" hint="Comma separated, up to 12">
            <TextInput
              id="circle-interests"
              value={interestsInput}
              onChange={(event) => setInterestsInput(event.target.value)}
              placeholder="Frontend, System design"
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
