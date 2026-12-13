import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";

import { createCompetition } from "../../services/competitionService";
import PageIntro from "../../components/ui/PageIntro";
import Button from "../../components/ui/Button";
import Surface from "../../components/ui/Surface";
import { Field, SelectInput, TextArea, TextInput } from "../../components/ui/Field";

function defaultDateLocal(offsetHours = 0) {
  const date = new Date(Date.now() + offsetHours * 3600 * 1000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export default function CreateCompetition() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [type, setType] = useState("quiz");
  const [difficulty, setDifficulty] = useState("intermediate");
  const [topicsInput, setTopicsInput] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [inviteCode, setInviteCode] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [maxAttempts, setMaxAttempts] = useState(2);
  const [maxParticipants, setMaxParticipants] = useState("");
  const [startsAt, setStartsAt] = useState(defaultDateLocal(0));
  const [endsAt, setEndsAt] = useState(defaultDateLocal(24 * 7));
  const [submitting, setSubmitting] = useState(false);

  const [questions, setQuestions] = useState([
    {
      prompt: "",
      type: "mcq",
      options: ["", "", "", ""],
      correctOptionIndex: 0,
      explanation: "",
      points: 10,
      language: "javascript",
      codeStarter: "",
      sampleInput: "",
      sampleOutput: "",
    },
  ]);

  const addQuestion = (questionType = type === "coding" ? "coding" : "mcq") => {
    setQuestions((previous) => [
      ...previous,
      {
        prompt: "",
        type: questionType,
        options: ["", "", "", ""],
        correctOptionIndex: 0,
        explanation: "",
        points: 10,
        language: "javascript",
        codeStarter: "",
        sampleInput: "",
        sampleOutput: "",
      },
    ]);
  };

  const removeQuestion = (index) => {
    if (questions.length <= 1) return;
    setQuestions((previous) => previous.filter((_, questionIndex) => questionIndex !== index));
  };

  const updateQuestion = (index, patch) => {
    setQuestions((previous) =>
      previous.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question,
      ),
    );
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    setQuestions((previous) =>
      previous.map((question, index) => {
        if (index !== questionIndex) return question;
        const nextOptions = [...question.options];
        nextOptions[optionIndex] = value;
        return { ...question, options: nextOptions };
      }),
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (title.trim().length < 3) {
      toast.error("Title must be at least 3 characters.");
      return;
    }

    for (let index = 0; index < questions.length; index += 1) {
      const question = questions[index];
      if (!question.prompt.trim()) {
        toast.error(`Question ${index + 1} needs a prompt.`);
        return;
      }
      if (question.type === "mcq") {
        const cleanOptions = question.options.map((option) => option.trim()).filter(Boolean);
        if (cleanOptions.length < 2) {
          toast.error(`Question ${index + 1} needs at least 2 options.`);
          return;
        }
      }
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
      type,
      difficulty,
      topics: topicsInput
        .split(",")
        .map((topic) => topic.trim())
        .filter(Boolean)
        .slice(0, 8),
      visibility,
      inviteCode: visibility === "private" ? inviteCode.trim() || undefined : undefined,
      durationMinutes: Number(durationMinutes) || 15,
      maxAttempts: Number(maxAttempts) || 1,
      maxParticipants: maxParticipants ? Number(maxParticipants) : null,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      questions: questions.map((question) => ({
        ...question,
        prompt: question.prompt.trim(),
        options:
          question.type === "mcq"
            ? question.options.map((option) => option.trim()).filter(Boolean)
            : [],
        points: Number(question.points) || 10,
      })),
    };

    try {
      setSubmitting(true);
      const res = await createCompetition(payload);
      const created = res.data?.competition;
      toast.success("Competition published!");
      navigate(`/competitions/${created._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to create competition.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageIntro
        backTo="/competitions"
        backLabel="Competitions"
        title="Host a competition"
        description="Set the timing and access, then write the questions. Participants see the same brief you write here."
        actions={
          <Button
            type="submit"
            form="create-competition"
            variant="primary"
            icon={CheckCircle2}
            loading={submitting}
          >
            Publish competition
          </Button>
        }
      />

      <form id="create-competition" onSubmit={handleSubmit} className="mt-6 space-y-8">
        <section>
          <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
            Identity
          </h2>
          <Surface className="space-y-4">
            <Field label="Title" htmlFor="comp-title" required>
              <TextInput
                id="comp-title"
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="React hooks and performance"
              />
            </Field>

            <Field label="Description" htmlFor="comp-description">
              <TextArea
                id="comp-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What participants are tested on"
              />
            </Field>

            <Field
              label="Rules and instructions"
              htmlFor="comp-instructions"
              hint="Explain what participants should know before starting"
            >
              <TextArea
                id="comp-instructions"
                rows={4}
                maxLength={5000}
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                placeholder="Describe the rules, submission expectations, and any resources participants may use."
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Format" htmlFor="comp-type">
                <SelectInput
                  id="comp-type"
                  value={type}
                  onChange={(event) => setType(event.target.value)}
                >
                  <option value="quiz">Knowledge quiz (MCQ)</option>
                  <option value="coding">Coding challenge</option>
                </SelectInput>
              </Field>

              <Field label="Difficulty" htmlFor="comp-difficulty">
                <SelectInput
                  id="comp-difficulty"
                  value={difficulty}
                  onChange={(event) => setDifficulty(event.target.value)}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </SelectInput>
              </Field>
            </div>

            <Field label="Topics" htmlFor="comp-topics" hint="Comma separated, up to 8">
              <TextInput
                id="comp-topics"
                value={topicsInput}
                onChange={(event) => setTopicsInput(event.target.value)}
                placeholder="React, JavaScript, DSA"
              />
            </Field>
          </Surface>
        </section>

        <section>
          <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
            Timing and access
          </h2>
          <Surface className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Duration (minutes)" htmlFor="comp-duration">
                <TextInput
                  id="comp-duration"
                  type="number"
                  min={1}
                  max={300}
                  value={durationMinutes}
                  onChange={(event) => setDurationMinutes(event.target.value)}
                />
              </Field>

              <Field label="Max attempts" htmlFor="comp-attempts">
                <TextInput
                  id="comp-attempts"
                  type="number"
                  min={1}
                  max={10}
                  value={maxAttempts}
                  onChange={(event) => setMaxAttempts(event.target.value)}
                />
              </Field>

              <Field
                label="Participant limit"
                htmlFor="comp-participants"
                hint="Leave empty for unlimited registration"
              >
                <TextInput
                  id="comp-participants"
                  type="number"
                  min={1}
                  max={10000}
                  value={maxParticipants}
                  onChange={(event) => setMaxParticipants(event.target.value)}
                  placeholder="Unlimited"
                />
              </Field>

              <Field label="Starts at" htmlFor="comp-starts">
                <TextInput
                  id="comp-starts"
                  type="datetime-local"
                  value={startsAt}
                  onChange={(event) => setStartsAt(event.target.value)}
                />
              </Field>

              <Field label="Ends at" htmlFor="comp-ends">
                <TextInput
                  id="comp-ends"
                  type="datetime-local"
                  value={endsAt}
                  onChange={(event) => setEndsAt(event.target.value)}
                />
              </Field>

              <Field label="Visibility" htmlFor="comp-visibility">
                <SelectInput
                  id="comp-visibility"
                  value={visibility}
                  onChange={(event) => setVisibility(event.target.value)}
                >
                  <option value="public">Public — anyone on ConnectMinds</option>
                  <option value="private">Private — invite code required</option>
                </SelectInput>
              </Field>

              {visibility === "private" && (
                <Field
                  label="Invite code"
                  htmlFor="comp-invite"
                  hint="Leave blank to generate one"
                >
                  <TextInput
                    id="comp-invite"
                    value={inviteCode}
                    onChange={(event) => setInviteCode(event.target.value)}
                    placeholder="Optional custom code"
                  />
                </Field>
              )}
            </div>
          </Surface>
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
              Questions ({questions.length})
            </h2>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" icon={Plus} onClick={() => addQuestion("mcq")}>
                Add MCQ
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={Plus}
                onClick={() => addQuestion("coding")}
              >
                Add coding task
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((question, index) => (
              <Surface key={index}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                    Question {index + 1} · {question.type === "mcq" ? "MCQ" : "Coding"}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-[12px] text-ink-muted">
                      Points
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={question.points}
                        onChange={(event) => updateQuestion(index, { points: event.target.value })}
                        aria-label={`Points for question ${index + 1}`}
                        className="w-16 rounded-sm border border-line bg-surface px-2 py-1 text-[12px] text-ink outline-none focus:border-brand"
                      />
                    </label>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(index)}
                        aria-label={`Remove question ${index + 1}`}
                        title="Remove question"
                        className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  value={question.prompt}
                  onChange={(event) => updateQuestion(index, { prompt: event.target.value })}
                  rows={2}
                  placeholder="Enter the question prompt"
                  aria-label={`Prompt for question ${index + 1}`}
                  className="mt-3 w-full resize-y rounded-md border border-line bg-surface-muted px-3 py-2 text-[13.5px] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-ink-faint focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15"
                />

                {question.type === "mcq" ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-[12px] font-medium text-ink-muted">
                      Options — select the correct answer
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {question.options.map((option, optionIndex) => {
                        const isCorrect = question.correctOptionIndex === optionIndex;
                        return (
                          <div
                            key={optionIndex}
                            className={[
                              "flex items-center gap-2 rounded-md border px-3 py-2",
                              isCorrect
                                ? "border-positive bg-positive-soft/60"
                                : "border-line bg-surface",
                            ].join(" ")}
                          >
                            <input
                              type="radio"
                              name={`correct_${index}`}
                              checked={isCorrect}
                              onChange={() => updateQuestion(index, { correctOptionIndex: optionIndex })}
                              aria-label={`Mark option ${optionIndex + 1} correct`}
                              className="accent-brand"
                            />
                            <input
                              type="text"
                              value={option}
                              onChange={(event) => updateOption(index, optionIndex, event.target.value)}
                              placeholder={`Option ${optionIndex + 1}`}
                              aria-label={`Option ${optionIndex + 1}`}
                              className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-faint"
                            />
                          </div>
                        );
                      })}
                    </div>

                    <TextInput
                      value={question.explanation}
                      onChange={(event) => updateQuestion(index, { explanation: event.target.value })}
                      placeholder="Explanation shown after submission (optional)"
                      aria-label="Explanation"
                    />
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <TextInput
                        value={question.language}
                        onChange={(event) => updateQuestion(index, { language: event.target.value })}
                        placeholder="Language"
                        aria-label="Language"
                      />
                      <TextInput
                        value={question.sampleInput}
                        onChange={(event) => updateQuestion(index, { sampleInput: event.target.value })}
                        placeholder="Sample input"
                        aria-label="Sample input"
                        className="font-mono"
                      />
                      <TextInput
                        value={question.sampleOutput}
                        onChange={(event) => updateQuestion(index, { sampleOutput: event.target.value })}
                        placeholder="Expected output"
                        aria-label="Expected output"
                        className="font-mono"
                      />
                    </div>
                    <textarea
                      value={question.codeStarter}
                      onChange={(event) => updateQuestion(index, { codeStarter: event.target.value })}
                      rows={3}
                      placeholder="// Optional starter code"
                      aria-label="Starter code"
                      className="cm-code w-full rounded-md bg-ink p-3 text-slate-100 outline-none focus:ring-2 focus:ring-brand/40"
                    />
                  </div>
                )}
              </Surface>
            ))}
          </div>
        </section>

        <div className="flex justify-end border-t border-line pt-5">
          <Button
            type="submit"
            variant="primary"
            icon={CheckCircle2}
            loading={submitting}
          >
            Publish competition
          </Button>
        </div>
      </form>
    </div>
  );
}
