import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { Trophy, Plus, Search, ChevronDown, ArrowRight, Award, Users, Clock, Lock } from "lucide-react";
import toast from "react-hot-toast";

import {
  listCompetitions,
  getMyCompetitionHistory,
  joinCompetition,
} from "../../services/competitionService";
import PageIntro, { SectionHeader } from "../../components/ui/PageIntro";
import SegmentedTabs from "../../components/ui/SegmentedTabs";
import Menu from "../../components/ui/Menu";
import Chip from "../../components/ui/Chip";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import { ListSkeleton } from "../../components/ui/Skeleton";
import { formatDateRange } from "../../utils/format";

const PHASES = [
  { id: "", label: "All status" },
  { id: "live", label: "Live" },
  { id: "upcoming", label: "Upcoming" },
  { id: "ended", label: "Ended" },
];

const TYPES = [
  { id: "", label: "All formats" },
  { id: "quiz", label: "Quizzes" },
  { id: "coding", label: "Coding challenges" },
];

const PHASE_DOT = {
  live: "bg-positive",
  upcoming: "bg-warning",
  ended: "bg-ink-faint",
};

export default function CompetitionsHub() {
  const [competitions, setCompetitions] = useState([]);
  const [history, setHistory] = useState({ attempts: [], registered: [], created: [] });
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState("");
  const [phase, setPhase] = useState("");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const searchRef = useRef("");
  const [tab, setTab] = useState("discover");

  const loadData = useCallback(async (searchTerm = searchRef.current) => {
    setLoading(true);
    try {
      const [listRes, historyRes] = await Promise.all([
        listCompetitions({ phase, type, search: searchTerm }),
        getMyCompetitionHistory(),
      ]);
      setCompetitions(listRes.data?.competitions || []);
      setHistory(historyRes.data || { attempts: [], registered: [], created: [] });
    } catch {
      toast.error("Unable to load competitions.");
    } finally {
      setLoading(false);
    }
  }, [phase, type]);

  useEffect(() => {
    // Fetching when the filter changes is the intended use of an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    loadData(searchRef.current);
  };

  const handleRegister = async (competition) => {
    try {
      setRegisteringId(competition._id);
      const result = await joinCompetition(competition._id);
      setCompetitions((previous) =>
        previous.map((entry) =>
          entry._id === competition._id
            ? {
                ...entry,
                isParticipant: true,
                canRegister: false,
                registrationStatus: "registered",
                participantCount: result.data?.participantCount ?? entry.participantCount,
              }
            : entry,
        ),
      );
      toast.success("You’re registered for this competition.");
      const historyResult = await getMyCompetitionHistory();
      setHistory(historyResult.data || { attempts: [], registered: [], created: [] });
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to register.");
    } finally {
      setRegisteringId("");
    }
  };

  const phaseLabel = PHASES.find((entry) => entry.id === phase)?.label || "All status";
  const typeLabel = TYPES.find((entry) => entry.id === type)?.label || "All formats";

  return (
    <div>
      <PageIntro
        title="Competitions"
        description="Timed quizzes and coding challenges. Enter one, or host your own."
        actions={
          <Button to="/competitions/create" variant="primary" icon={Plus}>
            Host competition
          </Button>
        }
      />

      <div className="flex flex-col gap-4 py-5 lg:flex-row lg:items-center lg:justify-between">
        <SegmentedTabs
          variant="segmented"
          ariaLabel="Competition sections"
          value={tab}
          onChange={setTab}
          items={[
            { id: "discover", label: "Discover" },
            {
              id: "history",
              label: "My competitions",
              count: history.registered.length + history.created.length,
            },
          ]}
        />

        {tab === "discover" && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-2">
              <Menu
                align="start"
                width="min-w-[11rem]"
                label="Filter by status"
                items={PHASES.map((entry) => ({
                  id: entry.id || "all",
                  label: entry.label,
                  selected: entry.id === phase,
                  onSelect: () => setPhase(entry.id),
                }))}
                trigger={
                  <button
                    type="button"
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-line-strong"
                  >
                    {phaseLabel}
                    <ChevronDown size={14} className="text-ink-muted" aria-hidden="true" />
                  </button>
                }
              />
              <Menu
                align="start"
                width="min-w-[11rem]"
                label="Filter by format"
                items={TYPES.map((entry) => ({
                  id: entry.id || "all",
                  label: entry.label,
                  selected: entry.id === type,
                  onSelect: () => setType(entry.id),
                }))}
                trigger={
                  <button
                    type="button"
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-line-strong"
                  >
                    {typeLabel}
                    <ChevronDown size={14} className="text-ink-muted" aria-hidden="true" />
                  </button>
                }
              />
            </div>

            <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
              <div className="relative min-w-0 flex-1 sm:w-56">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    searchRef.current = event.target.value;
                    setSearch(event.target.value);
                  }}
                  placeholder="Search competitions"
                  aria-label="Search competitions"
                  className="h-9 w-full rounded-md border border-line bg-surface pl-9 pr-3 text-[13px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-faint focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
              </div>
              <Button type="submit" size="sm" variant="secondary" className="!h-9">
                Find
              </Button>
            </form>
          </div>
        )}
      </div>

      {tab === "discover" ? (
        loading ? (
          <ListSkeleton rows={4} />
        ) : competitions.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No competitions match your filter"
            description="Try another status or format, or host the first challenge."
            action={
              phase || type || search ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setPhase("");
                    setType("");
                    searchRef.current = "";
                    setSearch("");
                  }}
                >
                  Clear filters
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="divide-y divide-line">
            {competitions.map((competition) => {
              const dates = formatDateRange(competition.startsAt, competition.endsAt);
              const hostName =
                competition.host?.name || competition.creator?.name || competition.createdBy?.name || "";
              const isDone = competition.phase === "ended";
              const isUpcoming = competition.phase === "upcoming";
              const isRegistering = registeringId === competition._id;
              const isClosed =
                !competition.canRegister &&
                !competition.canStart &&
                !competition.isParticipant &&
                !competition.isCreator &&
                !isDone;

              return (
                <div
                  key={competition._id}
                  className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-faint">
                        {competition.type === "coding" ? "Coding challenge" : "MCQ quiz"}
                      </span>
                      <Chip size="sm">{competition.difficulty || "intermediate"}</Chip>
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium capitalize text-ink-soft">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            PHASE_DOT[competition.phase] || "bg-ink-faint"
                          }`}
                        />
                        {competition.phase}
                      </span>
                      {competition.visibility === "private" && (
                        <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-faint">
                          <Lock size={10} aria-hidden="true" />
                          Private
                        </span>
                      )}
                      {competition.isParticipant && (
                        <Chip tone="accent" size="sm">
                          Registered
                        </Chip>
                      )}
                      {!competition.isParticipant && !competition.isCreator && (
                        <Chip
                          tone={competition.canRegister ? "accent" : "quiet"}
                          size="sm"
                        >
                          {competition.registrationStatus === "open"
                            ? "Registration open"
                            : competition.registrationStatus === "full"
                              ? "Full"
                              : "Registration closed"}
                        </Chip>
                      )}
                    </div>

                    <Link
                      to={`/competitions/${competition._id}`}
                      className="group mt-1 block"
                    >
                      <h2 className="font-display text-[17px] font-bold text-ink transition-colors group-hover:text-brand">
                        {competition.title}
                      </h2>
                    </Link>

                    {competition.description && (
                      <p className="cm-clamp-2 mt-1 max-w-[68ch] text-[13px] leading-relaxed text-ink-muted">
                        {competition.description}
                      </p>
                    )}

                    {Array.isArray(competition.topics) && competition.topics.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {competition.topics.slice(0, 4).map((topic) => (
                          <Chip key={topic} size="sm">
                            {topic}
                          </Chip>
                        ))}
                      </div>
                    )}

                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-faint">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} aria-hidden="true" />
                        {competition.durationMinutes} min
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users size={11} aria-hidden="true" />
                        {competition.participantCount} joined
                      </span>
                      {dates && <span>{dates}</span>}
                      {hostName && <span>Hosted by {hostName}</span>}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {competition.canRegister ? (
                      <Button
                        size="sm"
                        variant="primary"
                        loading={isRegistering}
                        onClick={() => handleRegister(competition)}
                      >
                        Register Now
                      </Button>
                    ) : isClosed ? (
                      <Button size="sm" disabled>
                        Closed
                      </Button>
                    ) : (
                      <Button
                        to={`/competitions/${competition._id}`}
                        size="sm"
                        variant={competition.canStart ? "primary" : "secondary"}
                        icon={ArrowRight}
                      >
                        {isDone
                          ? "View Results"
                          : competition.canStart
                            ? "Start Competition"
                            : competition.isParticipant && isUpcoming
                              ? "Registered"
                              : competition.registrationStatus === "hosted"
                                ? "View competition"
                                : competition.registrationStatus === "full"
                                  ? "Closed"
                                  : competition.isParticipant
                                    ? "View competition"
                                    : "Closed"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-8">
          <section>
            <SectionHeader title="Registered competitions" count={history.registered.length} />
            {history.registered.length === 0 ? (
              <p className="py-4 text-[13px] text-ink-muted">
                Competitions you register for will appear here.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {history.registered.map((competition) => (
                  <Link
                    key={competition._id}
                    to={`/competitions/${competition._id}`}
                    className="group flex items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-ink group-hover:text-brand">
                        {competition.title}
                      </p>
                      <p className="text-[12px] capitalize text-ink-faint">
                        {competition.phase} · {competition.type === "coding" ? "Coding" : "Quiz"} ·{" "}
                        {competition.startsAt
                          ? new Date(competition.startsAt).toLocaleDateString()
                          : "Schedule pending"}
                      </p>
                    </div>
                    <span className="shrink-0 text-[12px] font-medium text-brand">
                      {competition.phase === "ended"
                        ? "View results"
                        : competition.phase === "live"
                          ? "Open"
                          : "Registered"}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionHeader title="My attempts" count={history.attempts.length} />
            {history.attempts.length === 0 ? (
              <p className="py-4 text-[13px] text-ink-muted">
                You have not submitted an attempt yet.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {history.attempts.map((attempt) => (
                  <Link
                    key={attempt._id}
                    to={`/competitions/${attempt.competition?._id || attempt.competition}`}
                    className="group flex items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-ink transition-colors group-hover:text-brand">
                        {attempt.competition?.title || "Competition"}
                      </p>
                      <p className="text-[12px] text-ink-faint">
                        Attempt #{attempt.attemptNumber} · {attempt.timeSpentSeconds}s
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[13.5px] font-semibold text-ink">
                        {attempt.evaluationStatus === "pending_evaluation"
                          ? "Pending evaluation"
                          : `${attempt.score}/${attempt.maxScore}`}
                      </p>
                      <p className="text-[11.5px] capitalize text-ink-faint">
                        {attempt.status === "in_progress"
                          ? "In progress"
                          : attempt.evaluationStatus === "pending_evaluation"
                            ? "Coding review needed"
                            : `${attempt.percentage}%`}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionHeader title="Competitions I hosted" count={history.created.length} />
            {history.created.length === 0 ? (
              <div>
                <p className="py-4 text-[13px] text-ink-muted">
                  You have not hosted a competition yet.
                </p>
                <Button to="/competitions/create" variant="secondary" icon={Plus}>
                  Host competition
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {history.created.map((competition) => (
                  <Link
                    key={competition._id}
                    to={`/competitions/${competition._id}`}
                    className="group flex items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-ink transition-colors group-hover:text-brand">
                        {competition.title}
                      </p>
                      <p className="text-[12px] text-ink-faint">
                        {competition.questionCount} questions · {competition.participantCount}{" "}
                        participants
                      </p>
                    </div>
                    <span className="shrink-0 text-[11.5px] font-medium capitalize text-ink-muted">
                      {competition.phase}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <div className="flex items-center gap-2 border-t border-line pt-4 text-[12.5px] text-ink-muted">
            <Award size={14} aria-hidden="true" />
            Results and leaderboards are on each competition page.
          </div>
        </div>
      )}
    </div>
  );
}
