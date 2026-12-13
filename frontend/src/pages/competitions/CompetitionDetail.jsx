import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Clock,
  Play,
  CheckCircle2,
  XCircle,
  Lock,
  Loader2,
  Medal,
  Send,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getCompetitionById,
  joinCompetition,
  startCompetitionAttempt,
  saveCompetitionAttemptAnswers,
  submitCompetitionAttempt,
  getCompetitionLeaderboard,
  updateCompetition,
  cancelCompetition,
} from "../../services/competitionService";
import Avatar from "../../components/common/Avatar";

import PageIntro from "../../components/ui/PageIntro";
import SegmentedTabs from "../../components/ui/SegmentedTabs";
import StatRow from "../../components/ui/StatRow";
import Button from "../../components/ui/Button";
import Surface from "../../components/ui/Surface";
import Chip from "../../components/ui/Chip";
import EmptyState from "../../components/ui/EmptyState";
import { Field, TextArea, TextInput } from "../../components/ui/Field";
import { formatClock, formatDateRange } from "../../utils/format";

const PHASE_DOT = {
  live: "bg-positive",
  upcoming: "bg-warning",
  ended: "bg-ink-faint",
  cancelled: "bg-ink-faint",
};

export default function CompetitionDetail() {
  const { id } = useParams();
  const [comp, setComp] = useState(null);
  const [loadedId, setLoadedId] = useState("");
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState("");
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("overview");
  const [inviteInput, setInviteInput] = useState("");
  const [joining, setJoining] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [editing, setEditing] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editInstructions, setEditInstructions] = useState("");
  const [editTopics, setEditTopics] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [deadlineMs, setDeadlineMs] = useState(0);
  const [currentAttempt, setCurrentAttempt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const answerVersionRef = useRef(0);
  const submitLockRef = useRef(false);
  const loadedIdRef = useRef("");
  const requestVersionRef = useRef(0);

  const loadCompetition = useCallback(async () => {
    const requestVersion = ++requestVersionRef.current;
    try {
      const [competitionResult, leaderboardResult] = await Promise.allSettled([
        getCompetitionById(id),
        getCompetitionLeaderboard(id),
      ]);
      if (requestVersion !== requestVersionRef.current) return;
      if (competitionResult.status === "fulfilled") {
        const nextCompetition = competitionResult.value.data?.competition || null;
        setComp(nextCompetition);
        setLastResult(nextCompetition?.lastResult || null);
        if (nextCompetition?.currentAttempt) {
          const activeAttempt = nextCompetition.currentAttempt;
          setCurrentAttempt(activeAttempt);
          setAnswers(
            Object.fromEntries(
              (activeAttempt.answers || []).map((answer) => [
                String(answer.questionId),
                answer,
              ]),
            ),
          );
          answerVersionRef.current = activeAttempt.answerVersion || 0;
          setDeadlineMs(Date.now() + activeAttempt.remainingSeconds * 1000);
          setView("quiz");
        } else if (loadedIdRef.current !== id) {
          setCurrentAttempt(null);
          setAnswers({});
          setDeadlineMs(0);
          answerVersionRef.current = 0;
          submitLockRef.current = false;
          setView(
            nextCompetition?.lastResult && nextCompetition.phase === "ended"
              ? "results"
              : "overview",
          );
        } else if (nextCompetition?.lastResult && nextCompetition.phase === "ended") {
          setView("results");
        }
        loadedIdRef.current = id;
        setLoadedId(id);
      } else {
        setComp(null);
        loadedIdRef.current = id;
        setLoadedId(id);
        toast.error(
          competitionResult.reason?.response?.data?.message ||
            "Unable to load competition.",
        );
      }
      if (leaderboardResult.status === "fulfilled") {
        setLeaderboard(leaderboardResult.value.data?.leaderboard || []);
        setLeaderboardError("");
      } else {
        setLeaderboard([]);
        setLeaderboardError("Unable to load the leaderboard.");
      }
    } catch {
      if (requestVersion === requestVersionRef.current) {
        toast.error("Unable to load competition.");
      }
    } finally {
      if (requestVersion === requestVersionRef.current) {
        setLoading(false);
      }
    }
  }, [id]);

  const loadLeaderboard = useCallback(
    async (showError = true) => {
      if (showError) setLeaderboardLoading(true);
      try {
        const response = await getCompetitionLeaderboard(id);
        setLeaderboard(response.data?.leaderboard || []);
        setLeaderboardError("");
      } catch (err) {
        const message =
          err.response?.data?.message || "Unable to refresh the leaderboard.";
        setLeaderboardError(message);
        if (showError) toast.error(message);
      } finally {
        if (showError) setLeaderboardLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCompetition();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadCompetition]);

  useEffect(() => {
    if (view !== "leaderboard" || comp?.phase !== "live") return undefined;
    const timer = setInterval(() => {
      loadLeaderboard(false);
    }, 15_000);
    return () => clearInterval(timer);
  }, [comp?.phase, loadLeaderboard, view]);

  useEffect(() => {
    if (view !== "quiz" || !deadlineMs) return undefined;
    const updateRemaining = () => {
      setSecondsLeft(Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000)));
    };
    updateRemaining();
    const timer = setInterval(updateRemaining, 500);
    return () => clearInterval(timer);
  }, [view, deadlineMs]);

  useEffect(() => {
    if (view !== "quiz" || !currentAttempt?._id) return undefined;
    const version = answerVersionRef.current + 1;
    answerVersionRef.current = version;
    const timer = setTimeout(() => {
      saveCompetitionAttemptAnswers(id, currentAttempt._id, {
        version,
        answers: Object.values(answers),
      }).catch((err) => {
        toast.error(err.response?.data?.message || "Unable to save your answers.");
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [answers, currentAttempt?._id, id, view]);

  const handleJoinPrivate = async (event) => {
    event.preventDefault();
    try {
      setJoining(true);
      await joinCompetition(id, inviteInput.trim());
      toast.success("Registration complete.");
      await loadCompetition();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to register.");
    } finally {
      setJoining(false);
    }
  };

  const handleRegister = async () => {
    try {
      setRegistering(true);
      await joinCompetition(id);
      toast.success("You’re registered for this competition.");
      await loadCompetition();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to register.");
    } finally {
      setRegistering(false);
    }
  };

  const beginEditing = () => {
    setEditTitle(comp.title || "");
    setEditDescription(comp.description || "");
    setEditInstructions(comp.instructions || "");
    setEditTopics((comp.topics || []).join(", "));
    setEditing(true);
  };

  const handleUpdateCompetition = async (event) => {
    event.preventDefault();
    try {
      setSavingDetails(true);
      await updateCompetition(id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        instructions: editInstructions.trim(),
        topics: editTopics
          .split(",")
          .map((topic) => topic.trim())
          .filter(Boolean)
          .slice(0, 8),
      });
      setEditing(false);
      toast.success("Competition details updated.");
      await loadCompetition();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to update competition.");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleCancelCompetition = async () => {
    if (!window.confirm("Cancel this upcoming competition? This cannot be undone.")) {
      return;
    }
    try {
      setCancelling(true);
      await cancelCompetition(id);
      toast.success("Competition cancelled.");
      await loadCompetition();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to cancel competition.");
    } finally {
      setCancelling(false);
    }
  };

  const startQuiz = async () => {
    try {
      const response = await startCompetitionAttempt(id);
      const result = response.data;
      const initialAnswers = Object.fromEntries(
        (result.attempt.answers || []).map((answer) => [
          String(answer.questionId),
          answer,
        ]),
      );
      for (const question of result.questions || []) {
        initialAnswers[question._id] ||= {
          questionId: question._id,
          selectedOptionIndex: null,
          codeAnswer: question.codeStarter || "",
        };
      }
      setComp((previous) => ({
        ...previous,
        questions: result.questions,
        currentAttempt: result.attempt,
        canStart: true,
      }));
      setCurrentAttempt(result.attempt);
      setAnswers(initialAnswers);
      answerVersionRef.current = result.attempt.answerVersion || 0;
      setDeadlineMs(Date.now() + result.remainingSeconds * 1000);
      setView("quiz");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to start competition.");
    }
  };

  const handleSubmitAttempt = async () => {
    if (submitLockRef.current || !currentAttempt?._id) return;
    try {
      submitLockRef.current = true;
      setSubmitting(true);
      const payload = { attemptId: currentAttempt._id };
      if (Date.now() < deadlineMs) payload.answers = Object.values(answers);
      const res = await submitCompetitionAttempt(id, payload);
      setLastResult(res.data);
      setCurrentAttempt(null);
      setView("results");
      toast.success(
        res.data?.attempt?.evaluationStatus === "pending_evaluation"
          ? "Attempt submitted. Coding answers are pending evaluation."
          : "Attempt submitted and graded.",
      );
      await loadCompetition();
    } catch (err) {
      toast.error(err.response?.data?.message || "Submission failed.");
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  if (loading || loadedId !== id) {
    return (
      <div className="space-y-5">
        <div className="h-8 w-64 animate-pulse rounded-md bg-surface-sunken" />
        <div className="h-3 w-96 animate-pulse rounded-md bg-surface-sunken" />
        <div className="mt-8 flex justify-center py-10">
          <Loader2 size={24} className="animate-spin text-brand" aria-label="Loading competition" />
        </div>
      </div>
    );
  }

  if (!comp) {
    return (
      <EmptyState
        title="Competition not found"
        description="It may have been removed, or the link is incorrect."
        action={
          <Button to="/competitions" variant="secondary">
            All competitions
          </Button>
        }
      />
    );
  }

  const attemptsUsed = comp.myAttempts?.length || 0;
  const canAttempt = Boolean(comp.canStart);
  const dates = formatDateRange(comp.startsAt, comp.endsAt);

  /* Private invite gate */
  if (comp.requiresInviteCode) {
    return (
      <div className="mx-auto max-w-md py-10">
        <Surface className="text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-md bg-brand-soft text-brand">
            <Lock size={20} aria-hidden="true" />
          </span>
          <h1 className="mt-3 font-display text-[20px] font-bold text-ink">{comp.title}</h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">
            This competition is private. Enter its invite code to register and view the brief.
          </p>
          <form onSubmit={handleJoinPrivate} className="mt-4 space-y-3 text-left">
            <Field label="Invite code" htmlFor="invite-code">
              <TextInput
                id="invite-code"
                value={inviteInput}
                onChange={(event) => setInviteInput(event.target.value)}
                placeholder="Enter invite code"
                className="text-center font-mono uppercase"
              />
            </Field>
            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={joining}
              disabled={!inviteInput.trim()}
            >
              Register with code
            </Button>
          </form>
        </Surface>
      </div>
    );
  }

  /* Quiz mode takes over the page */
  if (view === "quiz") {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="sticky top-[60px] z-20 -mx-4 mb-5 flex items-center justify-between gap-3 border-b border-line bg-surface-muted/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:top-[100px]">
          <div className="min-w-0">
            <h1 className="truncate font-display text-[15px] font-bold text-ink">{comp.title}</h1>
            <p className="text-[12px] text-ink-muted">{comp.questions.length} questions</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className={[
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-semibold",
                secondsLeft < 60 ? "bg-danger-soft text-danger" : "bg-surface text-ink-soft border border-line",
              ].join(" ")}
            >
              <Clock size={13} aria-hidden="true" />
              <span className="font-mono">{formatClock(secondsLeft)}</span>
            </span>
            <Button
              variant="primary"
              size="sm"
              icon={Send}
              loading={submitting}
              onClick={handleSubmitAttempt}
            >
              {secondsLeft === 0 ? "Submit saved answers" : "Submit"}
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          {comp.questions.map((question, index) => {
            const answer = answers[question._id] || {};
            return (
              <Surface key={question._id}>
                <div className="flex items-center justify-between text-[11.5px] text-ink-faint">
                  <span className="font-semibold text-ink-muted">Question {index + 1}</span>
                  <span>{question.points} pts</span>
                </div>
                <p className="mt-1.5 whitespace-pre-line text-[15px] font-semibold text-ink">
                  {question.prompt}
                </p>

                {question.type === "mcq" ? (
                  <div className="mt-3 space-y-2">
                    {question.options.map((option, optionIndex) => {
                      const selected = answer.selectedOptionIndex === optionIndex;
                      return (
                        <button
                          key={optionIndex}
                          type="button"
                          disabled={secondsLeft === 0 || submitting}
                          onClick={() =>
                            setAnswers((previous) => ({
                              ...previous,
                              [question._id]: { ...previous[question._id], selectedOptionIndex: optionIndex },
                            }))
                          }
                          className={[
                            "flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left text-[13.5px]",
                            "transition-[border-color,background-color] duration-150",
                            selected
                              ? "border-brand bg-brand-soft font-medium text-ink"
                              : "border-line bg-surface text-ink-soft hover:border-line-strong",
                          ].join(" ")}
                          aria-pressed={selected}
                        >
                          <span
                            className={[
                              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
                              selected
                                ? "border-brand bg-brand text-ink-inverse"
                                : "border-line-strong text-ink-muted",
                            ].join(" ")}
                          >
                            {String.fromCharCode(65 + optionIndex)}
                          </span>
                          <span className="min-w-0">{option}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
                    {(question.sampleInput || question.sampleOutput) && (
                      <div className="cm-code rounded-md bg-surface-muted p-3 text-ink-muted">
                        {question.sampleInput && <div>Input: {question.sampleInput}</div>}
                        {question.sampleOutput && <div>Output: {question.sampleOutput}</div>}
                      </div>
                    )}
                    <textarea
                      value={answer.codeAnswer || ""}
                      disabled={secondsLeft === 0 || submitting}
                      onChange={(event) =>
                        setAnswers((previous) => ({
                          ...previous,
                          [question._id]: { ...previous[question._id], codeAnswer: event.target.value },
                        }))
                      }
                      rows={8}
                      placeholder="// Write your solution here"
                      aria-label={`Answer for question ${index + 1}`}
                      className="cm-code w-full rounded-md bg-ink p-3 text-slate-100 outline-none focus:ring-2 focus:ring-brand/40"
                    />
                  </div>
                )}
              </Surface>
            );
          })}
        </div>

        {secondsLeft === 0 && (
          <p className="text-right text-[12.5px] text-danger">
            Time is up. Submission will use your most recently saved answers.
          </p>
        )}

        <div className="mt-5 flex justify-end">
          <Button variant="primary" icon={Send} loading={submitting} onClick={handleSubmitAttempt}>
            {secondsLeft === 0 ? "Submit saved answers" : "Submit attempt"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageIntro
        backTo="/competitions"
        backLabel="Competitions"
        title={comp.title}
        description={comp.description}
        meta={
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Chip tone="quiet" size="sm">
              {comp.type === "coding" ? "Coding challenge" : "MCQ quiz"}
            </Chip>
            <Chip tone="quiet" size="sm">
              {comp.difficulty}
            </Chip>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium capitalize text-ink-soft">
              <span
                className={`h-1.5 w-1.5 rounded-full ${PHASE_DOT[comp.phase] || "bg-ink-faint"}`}
              />
              {comp.phase}
            </span>
            {dates && <span className="text-[12px] text-ink-faint">{dates}</span>}
            {comp.creator?.name && (
              <span className="text-[12px] text-ink-faint">
                Hosted by {comp.creator.name}
              </span>
            )}
            {comp.requiresInviteCode && (
              <span className="inline-flex items-center gap-1 text-[12px] text-ink-faint">
                <Lock size={11} aria-hidden="true" />
                Invite only
              </span>
            )}
          </div>
        }
        actions={
          canAttempt ? (
            <Button variant="primary" icon={Play} onClick={startQuiz}>
              {comp.currentAttempt
                ? "Resume competition"
                : attemptsUsed > 0
                  ? "Start another attempt"
                  : "Start competition"}
            </Button>
          ) : comp.canRegister ? (
            <Button variant="primary" loading={registering} onClick={handleRegister}>
              Register Now
            </Button>
          ) : comp.isCreator && comp.phase === "upcoming" ? (
            comp.participantCount === 0 ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={beginEditing}>
                  Edit details
                </Button>
                <Button
                  variant="dangerQuiet"
                  loading={cancelling}
                  onClick={handleCancelCompetition}
                >
                  Cancel competition
                </Button>
              </div>
            ) : (
              <p className="max-w-[22rem] text-[12.5px] leading-relaxed text-ink-muted sm:text-right">
                Editing and cancellation close after a participant registers.
              </p>
            )
          ) : (
            <p className="max-w-[22rem] text-[12.5px] leading-relaxed text-ink-muted sm:text-right">
              {comp.phase === "upcoming"
                ? comp.isParticipant
                  ? "You’re registered. The competition opens at its start time."
                  : "Registration is unavailable."
                : comp.phase === "ended"
                  ? "This competition has ended. Review the results below."
                  : comp.phase === "cancelled"
                    ? "This competition was cancelled by its host."
                  : comp.registrationStatus === "full"
                    ? "This competition has reached its participant limit."
                    : comp.isParticipant
                      ? "You have used all allowed attempts."
                      : "Registration is closed."}
            </p>
          )
        }
      />

      <StatRow
        className="mt-6"
        items={[
          { label: "Questions", value: comp.questionCount },
          { label: "Duration", value: `${comp.durationMinutes} min` },
          { label: "Attempts", value: `${attemptsUsed} / ${comp.maxAttempts}` },
          { label: "Participants", value: comp.participantCount },
          {
            label: "Registration",
            value:
              comp.registrationStatus === "registered"
                ? "Registered"
                : comp.registrationStatus === "hosted"
                  ? "Hosted by you"
                  : comp.registrationStatus === "full"
                    ? "Full"
                    : comp.registrationStatus === "closed"
                      ? "Closed"
                      : "Open",
          },
        ]}
      />

      <div className="mt-6">
        <SegmentedTabs
          ariaLabel="Competition views"
          value={view}
          onChange={setView}
          items={[
            { id: "overview", label: "Overview" },
            { id: "leaderboard", label: "Leaderboard", count: leaderboard.length },
            ...(lastResult ? [{ id: "results", label: "Last result" }] : []),
          ]}
        />
      </div>

      {view === "overview" && (
        <div className="space-y-6 pt-6">
          {editing && (
            <Surface>
              <form onSubmit={handleUpdateCompetition} className="space-y-4">
                <h2 className="font-display text-[16px] font-bold text-ink">
                  Edit upcoming competition
                </h2>
                <Field label="Title" htmlFor="edit-comp-title" required>
                  <TextInput
                    id="edit-comp-title"
                    required
                    minLength={3}
                    maxLength={150}
                    value={editTitle}
                    onChange={(event) => setEditTitle(event.target.value)}
                  />
                </Field>
                <Field label="Description" htmlFor="edit-comp-description">
                  <TextArea
                    id="edit-comp-description"
                    rows={3}
                    maxLength={2000}
                    value={editDescription}
                    onChange={(event) => setEditDescription(event.target.value)}
                  />
                </Field>
                <Field label="Rules and instructions" htmlFor="edit-comp-instructions">
                  <TextArea
                    id="edit-comp-instructions"
                    rows={3}
                    maxLength={5000}
                    value={editInstructions}
                    onChange={(event) => setEditInstructions(event.target.value)}
                  />
                </Field>
                <Field label="Topics" htmlFor="edit-comp-topics" hint="Comma separated, up to 8">
                  <TextInput
                    id="edit-comp-topics"
                    value={editTopics}
                    onChange={(event) => setEditTopics(event.target.value)}
                  />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" onClick={() => setEditing(false)}>
                    Close
                  </Button>
                  <Button type="submit" variant="primary" loading={savingDetails}>
                    Save changes
                  </Button>
                </div>
              </form>
            </Surface>
          )}

          {comp.isCreator && comp.visibility === "private" && comp.inviteCode && (
            <Surface tone="sunken" className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13px] font-semibold text-ink">Invite code</span>
              <code className="cm-code text-[14px] font-bold tracking-[0.12em] text-brand">
                {comp.inviteCode}
              </code>
            </Surface>
          )}

          <section>
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
              About this competition
            </h2>
            <p className="mt-2 max-w-[70ch] text-[13.5px] leading-relaxed text-ink-soft">
              {comp.description || "No description was provided for this competition."}
            </p>
            {Array.isArray(comp.topics) && comp.topics.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {comp.topics.map((topic) => (
                  <Chip key={topic} size="sm">
                    {topic}
                  </Chip>
                ))}
              </div>
            )}
            <p className="mt-2 text-[12.5px] text-ink-faint">
              {comp.questionCount} questions · {comp.durationMinutes} minutes ·{" "}
              {comp.maxAttempts} {comp.maxAttempts === 1 ? "attempt" : "attempts"} allowed
              {comp.maxParticipants != null
                ? ` · ${comp.maxParticipants} participant limit`
                : " · no participant limit"}
            </p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-ink-muted">
              Registration closes when the competition starts. Your attempt is timed by the
              server; an unfinished attempt uses your last saved answers.
            </p>
          </section>

          <section>
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
              Rules and instructions
            </h2>
            <p className="mt-2 max-w-[70ch] whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
              {comp.instructions ||
                "No additional rules were provided. Submit your answers before the server timer expires."}
            </p>
          </section>

          <section className="grid gap-3 border-t border-line pt-5 text-[12.5px] sm:grid-cols-2">
            <p className="text-ink-muted">
              <span className="font-semibold text-ink">Registration deadline:</span>{" "}
              {new Date(comp.startsAt).toLocaleString()}
            </p>
            <p className="text-ink-muted">
              <span className="font-semibold text-ink">Ends:</span>{" "}
              {new Date(comp.endsAt).toLocaleString()}
            </p>
          </section>

          {attemptsUsed > 0 && (
            <section>
              <h2 className="border-b border-line pb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
                My attempts
              </h2>
              <div className="divide-y divide-line">
                {comp.myAttempts.map((attempt) => (
                  <div key={attempt._id} className="flex items-center justify-between gap-3 py-3">
                    <span className="text-[13px] text-ink-soft">
                      Attempt #{attempt.attemptNumber}
                    </span>
                    <span className="text-[13px] font-semibold text-ink">
                      {attempt.status === "in_progress"
                        ? "In progress"
                        : attempt.status === "expired"
                          ? "Expired"
                          : attempt.evaluationStatus === "pending_evaluation"
                            ? "Pending coding evaluation"
                            : `${attempt.score} / ${attempt.maxScore} (${attempt.percentage}%)`}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <p className="text-[12.5px] text-ink-faint">
            Registration closes at the competition start time.{" "}
            <Link to="/competitions" className="font-semibold text-brand">
              Back to competitions
            </Link>
          </p>
        </div>
      )}

      {view === "results" && lastResult && (
        <div className="space-y-6 pt-6">
          {lastResult.resultsAvailable === false && (
            <p className="rounded-md border border-line bg-surface-muted p-3 text-[12.5px] leading-relaxed text-ink-muted">
              Your submission is recorded. Detailed answers become available when the competition
              ends or you have used all allowed attempts.
            </p>
          )}
          <div className="border-b border-line pb-5">
            {lastResult.attempt.evaluationStatus === "pending_evaluation" && (
              <p className="mb-2 text-[12.5px] font-semibold text-warning">
                Coding answers are pending evaluation. The score below includes only automatically
                graded quiz questions.
              </p>
            )}
            <p className="font-display text-[30px] font-extrabold leading-none text-ink">
              {lastResult.attempt.score}
              <span className="text-ink-faint"> / {lastResult.attempt.maxScore}</span>
            </p>
            <p className="mt-1.5 text-[13px] text-ink-muted">
              {lastResult.attempt.percentage}% · attempt #{lastResult.attempt.attemptNumber} ·
              completed in {lastResult.attempt.timeSpentSeconds}s
            </p>
          </div>

          <div className="divide-y divide-line">
            {lastResult.review.map((item, index) => (
              <div key={item.questionId} className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[11.5px] font-semibold text-ink-faint">Question {index + 1}</p>
                  {item.evaluationStatus === "pending_evaluation" ? (
                    <span className="text-[12px] font-semibold text-warning">
                      Pending evaluation
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 text-[12px] font-semibold ${
                        item.isCorrect ? "text-positive" : "text-danger"
                      }`}
                    >
                      {item.isCorrect ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                      {item.pointsEarned}/{item.points} pts
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[14px] font-semibold text-ink">{item.prompt}</p>

                {item.type === "mcq" && (
                  <div className="mt-1.5 space-y-1 text-[12.5px]">
                    <p className="text-ink-muted">
                      Your answer:{" "}
                      <span className="font-medium text-ink-soft">
                        {item.selectedOptionIndex !== null
                          ? item.options[item.selectedOptionIndex]
                          : "Unanswered"}
                      </span>
                    </p>
                    <p className="text-positive">
                      Correct answer:{" "}
                      <span className="font-medium">{item.options[item.correctOptionIndex]}</span>
                    </p>
                  </div>
                )}

                {item.type === "coding" && (
                  <pre className="cm-code mt-2 overflow-x-auto rounded-md bg-ink p-3 text-[12px] text-slate-100">
                    {item.codeAnswer || "No code submitted."}
                  </pre>
                )}

                {item.explanation && (
                  <p className="mt-2 rounded-md bg-surface-muted p-2.5 text-[12.5px] leading-relaxed text-ink-muted">
                    {item.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {view === "leaderboard" && (
        <section className="pt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[16px] font-bold text-ink">Leaderboard</h2>
                {comp.phase === "live" && (
                  <Chip tone="accent" size="sm">
                    Live
                  </Chip>
                )}
              </div>
              <p className="mt-1 text-[12px] text-ink-muted">
                {comp.phase === "live"
                  ? "Refreshes automatically every 15 seconds while this view is open."
                  : "Rankings use each participant’s best evaluated attempt."}
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              icon={RefreshCw}
              loading={leaderboardLoading}
              onClick={() => loadLeaderboard()}
            >
              Refresh
            </Button>
          </div>

          {comp.type === "coding" && (
            <p className="mb-3 text-[12px] text-ink-faint">
              Coding submissions appear here only after an evaluation service records a score.
            </p>
          )}

          {leaderboardError ? (
            <div className="rounded-md border border-danger/20 bg-danger-soft/40 p-4 text-[13px] text-danger">
              <p>{leaderboardError}</p>
              <button
                type="button"
                className="mt-2 font-semibold underline underline-offset-2"
                onClick={() => loadLeaderboard()}
              >
                Try again
              </button>
            </div>
          ) : leaderboard.length === 0 ? (
            <EmptyState
              icon={Medal}
              title="No evaluated submissions yet"
              description="Participants appear after submitting an attempt with an available score."
            />
          ) : (
            <div className="divide-y divide-line">
              {leaderboard.map((row) => (
                <div key={row.userId} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11.5px] font-bold ${
                        row.rank === 1
                          ? "bg-warning-soft text-warning"
                          : row.rank <= 3
                            ? "bg-surface-sunken text-ink-soft"
                            : "text-ink-faint"
                      }`}
                    >
                      {row.rank}
                    </span>
                    <Avatar src={row.avatar} name={row.name} size="sm" />
                    <div className="min-w-0">
                      <Link
                        to={`/profile/${row.userId}`}
                        className="block truncate text-[13.5px] font-semibold text-ink transition-colors hover:text-brand"
                      >
                        {row.name}
                      </Link>
                      <span className="text-[11.5px] text-ink-faint">
                        {row.attemptsCount} attempt{row.attemptsCount === 1 ? "" : "s"} ·{" "}
                        {row.timeSpentSeconds}s
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[13.5px] font-semibold text-ink">
                      {row.bestScore}/{row.maxScore}
                    </p>
                    <p className="text-[11.5px] text-ink-faint">{row.bestPercentage}%</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
