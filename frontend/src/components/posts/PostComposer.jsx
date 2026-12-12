import { useState } from 'react';
import {
  X,
  Lightbulb,
  FileText,
  HelpCircle,
  Code2,
  BookOpen,
  Zap,
  Loader2,
  Plus,
  Trash2,
  PenLine,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createPost } from '../../services/postService';

// ── Post type config ────────────────────────────────────────────────────────

const POST_TYPES = [
  { id: 'thought',    label: 'Thought',    Icon: Lightbulb,   color: 'blue'    },
  { id: 'note',       label: 'Note',       Icon: FileText,    color: 'emerald' },
  { id: 'quiz',       label: 'Quiz',       Icon: HelpCircle,  color: 'violet'  },
  { id: 'project',    label: 'Project',    Icon: Code2,       color: 'orange'  },
  { id: 'tutorial',   label: 'Tutorial',   Icon: BookOpen,    color: 'cyan'    },
  { id: 'motivation', label: 'Motivation', Icon: Zap,         color: 'rose'    },
];

// Active tab accent per type
const TYPE_STYLES = {
  blue:    { ring: 'ring-blue-200',    activeBg: 'bg-blue-600',    activeText: 'text-white', chip: 'bg-blue-50 text-blue-700 border-blue-200',    focusInput: 'focus:border-blue-400 focus:ring-blue-100'    },
  emerald: { ring: 'ring-emerald-200', activeBg: 'bg-emerald-600', activeText: 'text-white', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', focusInput: 'focus:border-emerald-400 focus:ring-emerald-100' },
  violet:  { ring: 'ring-violet-200',  activeBg: 'bg-violet-600',  activeText: 'text-white', chip: 'bg-violet-50 text-violet-700 border-violet-200',  focusInput: 'focus:border-violet-400 focus:ring-violet-100'  },
  orange:  { ring: 'ring-orange-200',  activeBg: 'bg-orange-500',  activeText: 'text-white', chip: 'bg-orange-50 text-orange-600 border-orange-200',  focusInput: 'focus:border-orange-400 focus:ring-orange-100'  },
  cyan:    { ring: 'ring-cyan-200',    activeBg: 'bg-cyan-600',    activeText: 'text-white', chip: 'bg-cyan-50 text-cyan-700 border-cyan-200',       focusInput: 'focus:border-cyan-400 focus:ring-cyan-100'      },
  rose:    { ring: 'ring-rose-200',    activeBg: 'bg-rose-600',    activeText: 'text-white', chip: 'bg-rose-50 text-rose-700 border-rose-200',       focusInput: 'focus:border-rose-400 focus:ring-rose-100'      },
};

// ── Helpers ─────────────────────────────────────────────────────────────────

function parseTags(raw) {
  return [...new Set(raw.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean))];
}

function emptyQuestion() {
  return { text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' };
}

function FieldInput({ value, onChange, placeholder, maxLength, type = 'text', accentClass = '' }) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      maxLength={maxLength}
      className={`w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-[#101B35] outline-none transition focus:bg-white focus:ring-2 ${accentClass}`}
    />
  );
}

function FieldTextarea({ value, onChange, placeholder, maxLength, rows = 4, monospace = false, accentClass = '' }) {
  return (
    <div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={rows}
        className={`w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:ring-2 ${
          monospace
            ? 'bg-[#0d1117] text-green-400 font-mono focus:border-cyan-400'
            : 'bg-slate-50 text-[#101B35] focus:bg-white'
        } ${accentClass}`}
      />
      {maxLength && (
        <p className="mt-1 text-right text-xs text-slate-400">{value.length}/{maxLength}</p>
      )}
    </div>
  );
}

// ── Sub-forms ────────────────────────────────────────────────────────────────

function ThoughtForm({ data, onChange, s }) {
  return (
    <div className="space-y-3">
      <FieldTextarea value={data.content} onChange={(v) => onChange({ ...data, content: v })} placeholder="What's on your mind? Share an idea, insight, or question…" maxLength={2000} rows={5} accentClass={s.focusInput} />
      <FieldInput value={data.tags} onChange={(v) => onChange({ ...data, tags: v })} placeholder="Tags: React, AI, JavaScript (comma-separated)" accentClass={s.focusInput} />
    </div>
  );
}

function NoteForm({ data, onChange, s }) {
  return (
    <div className="space-y-3">
      <FieldInput value={data.title} onChange={(v) => onChange({ ...data, title: v })} placeholder="Note title" maxLength={100} accentClass={s.focusInput} />
      <FieldTextarea value={data.content} onChange={(v) => onChange({ ...data, content: v })} placeholder="Note body or description…" maxLength={2000} rows={5} accentClass={s.focusInput} />
      <FieldInput value={data.subject} onChange={(v) => onChange({ ...data, subject: v })} placeholder="Subject (e.g. Data Structures, Machine Learning)" maxLength={50} accentClass={s.focusInput} />
      <FieldInput value={data.tags} onChange={(v) => onChange({ ...data, tags: v })} placeholder="Tags (comma-separated)" accentClass={s.focusInput} />
    </div>
  );
}

function QuizForm({ data, onChange, s }) {
  const updateQuestion = (idx, field, value) => {
    onChange({ ...data, questions: data.questions.map((q, i) => i === idx ? { ...q, [field]: value } : q) });
  };
  const updateOption = (qIdx, oIdx, value) => {
    onChange({
      ...data,
      questions: data.questions.map((q, i) => {
        if (i !== qIdx) return q;
        const opts = [...q.options]; opts[oIdx] = value; return { ...q, options: opts };
      }),
    });
  };

  return (
    <div className="space-y-3">
      <FieldInput value={data.title} onChange={(v) => onChange({ ...data, title: v })} placeholder="Quiz title" maxLength={100} accentClass={s.focusInput} />
      <FieldTextarea value={data.content} onChange={(v) => onChange({ ...data, content: v })} placeholder="Quiz description" maxLength={500} rows={3} accentClass={s.focusInput} />

      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
        {data.questions.map((q, qIdx) => (
          <div key={qIdx} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Question {qIdx + 1}</span>
              <button type="button" onClick={() => onChange({ ...data, questions: data.questions.filter((_, i) => i !== qIdx) })}
                className="rounded-lg p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition">
                <Trash2 size={13} />
              </button>
            </div>
            <input value={q.text} onChange={(e) => updateQuestion(qIdx, 'text', e.target.value)} placeholder="Question text"
              className={`w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:ring-2 ${s.focusInput}`} />
            <div className="grid grid-cols-2 gap-2">
              {q.options.map((opt, oIdx) => (
                <div key={oIdx} className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-400 w-4 shrink-0">{String.fromCharCode(65 + oIdx)}</span>
                  <input value={opt} onChange={(e) => updateOption(qIdx, oIdx, e.target.value)} placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                    className={`flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none transition focus:ring-2 ${s.focusInput}`} />
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-slate-600 shrink-0">Correct:</label>
              <select value={q.correctIndex} onChange={(e) => updateQuestion(qIdx, 'correctIndex', Number(e.target.value))}
                className={`rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none transition focus:ring-2 ${s.focusInput}`}>
                {['A','B','C','D'].map((l,i) => <option key={i} value={i}>{l}</option>)}
              </select>
            </div>
            <input value={q.explanation} onChange={(e) => updateQuestion(qIdx, 'explanation', e.target.value)} placeholder="Explanation (optional)"
              className={`w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:ring-2 ${s.focusInput}`} />
          </div>
        ))}
      </div>

      <button type="button" onClick={() => onChange({ ...data, questions: [...data.questions, emptyQuestion()] })}
        className="flex items-center justify-center gap-2 w-full rounded-xl border border-dashed border-violet-300 py-2.5 text-sm font-medium text-violet-600 hover:bg-violet-50 transition">
        <Plus size={15} /> Add Question
      </button>

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-slate-600 shrink-0">Difficulty:</label>
        <select value={data.difficulty} onChange={(e) => onChange({ ...data, difficulty: e.target.value })}
          className={`rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:ring-2 ${s.focusInput}`}>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>
      <FieldInput value={data.tags} onChange={(v) => onChange({ ...data, tags: v })} placeholder="Tags (comma-separated)" accentClass={s.focusInput} />
    </div>
  );
}

function ProjectForm({ data, onChange, s }) {
  return (
    <div className="space-y-3">
      <FieldInput value={data.title} onChange={(v) => onChange({ ...data, title: v })} placeholder="Project title" maxLength={100} accentClass={s.focusInput} />
      <FieldTextarea value={data.content} onChange={(v) => onChange({ ...data, content: v })} placeholder="Project description — what does it do? what problem does it solve?" maxLength={1000} rows={4} accentClass={s.focusInput} />
      <FieldInput value={data.techStack} onChange={(v) => onChange({ ...data, techStack: v })} placeholder="Tech stack: React, Node.js, MongoDB (comma-separated)" accentClass={s.focusInput} />
      <FieldInput value={data.githubUrl} onChange={(v) => onChange({ ...data, githubUrl: v })} placeholder="GitHub URL (optional)" type="url" accentClass={s.focusInput} />
      <FieldInput value={data.liveUrl} onChange={(v) => onChange({ ...data, liveUrl: v })} placeholder="Live demo URL (optional)" type="url" accentClass={s.focusInput} />
      <FieldTextarea value={data.learningOutcomes} onChange={(v) => onChange({ ...data, learningOutcomes: v })} placeholder="What did you learn building this?" maxLength={500} rows={3} accentClass={s.focusInput} />
      <FieldInput value={data.tags} onChange={(v) => onChange({ ...data, tags: v })} placeholder="Tags (comma-separated)" accentClass={s.focusInput} />
    </div>
  );
}

function TutorialForm({ data, onChange, s }) {
  return (
    <div className="space-y-3">
      <FieldInput value={data.title} onChange={(v) => onChange({ ...data, title: v })} placeholder="Tutorial title" maxLength={100} accentClass={s.focusInput} />
      <FieldTextarea value={data.content} onChange={(v) => onChange({ ...data, content: v })} placeholder="Tutorial content — explain step by step…" maxLength={3000} rows={6} accentClass={s.focusInput} />
      <div>
        <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Code snippet (optional)</label>
        <FieldTextarea value={data.codeSnippet} onChange={(v) => onChange({ ...data, codeSnippet: v })} placeholder="// paste your code here" maxLength={2000} rows={5} monospace accentClass={s.focusInput} />
      </div>
      <FieldInput value={data.resourceLinks} onChange={(v) => onChange({ ...data, resourceLinks: v })} placeholder="Resource links (comma-separated URLs)" accentClass={s.focusInput} />
      <FieldInput value={data.tags} onChange={(v) => onChange({ ...data, tags: v })} placeholder="Tags (comma-separated)" accentClass={s.focusInput} />
    </div>
  );
}

function MotivationForm({ data, onChange, s }) {
  return (
    <div className="space-y-3">
      <FieldTextarea value={data.content} onChange={(v) => onChange({ ...data, content: v })} placeholder="Share something inspiring — a quote, lesson learned, or personal win…" maxLength={500} rows={5} accentClass={s.focusInput} />
      <FieldInput value={data.tags} onChange={(v) => onChange({ ...data, tags: v })} placeholder="Tags (comma-separated)" accentClass={s.focusInput} />
    </div>
  );
}

// ── Initial state ────────────────────────────────────────────────────────────

function initialData(typeId) {
  switch (typeId) {
    case 'thought':    return { content: '', tags: '' };
    case 'note':       return { title: '', content: '', subject: '', tags: '' };
    case 'quiz':       return { title: '', content: '', questions: [emptyQuestion()], difficulty: 'medium', tags: '' };
    case 'project':    return { title: '', content: '', techStack: '', githubUrl: '', liveUrl: '', learningOutcomes: '', tags: '' };
    case 'tutorial':   return { title: '', content: '', codeSnippet: '', resourceLinks: '', tags: '' };
    case 'motivation': return { content: '', tags: '' };
    default:           return { content: '', tags: '' };
  }
}

// ── Build payload ────────────────────────────────────────────────────────────

function buildPayload(typeId, data) {
  const tags = parseTags(data.tags);
  const content = data.content.trim();

  switch (typeId) {
    case 'thought':
      return { content, tags, visibility: 'public', postType: 'thought', typeData: {} };
    case 'note':
      return { content, tags, visibility: 'public', postType: 'note', typeData: { title: data.title.trim(), subject: data.subject.trim() } };
    case 'quiz': {
      const questions = data.questions.map((q) => ({
        text: q.text.trim(),
        options: q.options.map((o) => o.trim()),
        correctIndex: q.correctIndex,
        explanation: q.explanation.trim(),
      }));
      return { content, tags, visibility: 'public', postType: 'quiz', typeData: { title: data.title.trim(), difficulty: data.difficulty, questions } };
    }
    case 'project': {
      const techStack = data.techStack.split(',').map((t) => t.trim()).filter(Boolean);
      return { content, tags, visibility: 'public', postType: 'project', typeData: { title: data.title.trim(), techStack, githubUrl: data.githubUrl.trim(), liveUrl: data.liveUrl.trim(), learningOutcomes: data.learningOutcomes.trim() } };
    }
    case 'tutorial': {
      const resourceLinks = data.resourceLinks.split(',').map((l) => l.trim()).filter(Boolean);
      return { content, tags, visibility: 'public', postType: 'tutorial', typeData: { title: data.title.trim(), codeSnippet: data.codeSnippet.trim(), resourceLinks } };
    }
    case 'motivation':
      return { content, tags, visibility: 'public', postType: 'motivation', typeData: {} };
    default:
      return { content, tags, visibility: 'public', postType: typeId, typeData: {} };
  }
}

// ── Validation ───────────────────────────────────────────────────────────────

function validate(typeId, data) {
  if (!data.content.trim()) return 'Please add some content.';
  const tags = parseTags(data.tags);
  if (tags.length > 10) return 'Use up to 10 tags.';
  if (tags.some((t) => t.length > 30)) return 'Each tag must be 30 characters or fewer.';
  if (['note', 'quiz', 'project', 'tutorial'].includes(typeId) && !data.title?.trim()) return 'Please add a title.';
  if (typeId === 'quiz') {
    if (!data.questions.length) return 'Add at least one question.';
    for (const q of data.questions) {
      if (!q.text.trim()) return 'All questions must have text.';
      if (q.options.some((o) => !o.trim())) return 'All answer options must be filled in.';
    }
  }
  return null;
}

// ── Main component ────────────────────────────────────────────────────────────

export default function PostComposer({ onPostCreated, user }) {
  const [open, setOpen] = useState(false);
  const [activeType, setActiveType] = useState('thought');
  const [formData, setFormData] = useState(initialData('thought'));
  const [submitting, setSubmitting] = useState(false);

  const switchType = (typeId) => { setActiveType(typeId); setFormData(initialData(typeId)); };

  const handleClose = () => {
    setOpen(false);
    setActiveType('thought');
    setFormData(initialData('thought'));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = validate(activeType, formData);
    if (error) { toast.error(error); return; }
    try {
      setSubmitting(true);
      const payload = buildPayload(activeType, formData);
      await createPost(payload);
      toast.success('Post published!');
      handleClose();
      onPostCreated?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  const getInitials = (name = 'U') =>
    (name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  const activeConfig = POST_TYPES.find((t) => t.id === activeType);
  const s = TYPE_STYLES[activeConfig?.color || 'blue'];

  return (
    <>
      {/* ── Composer trigger ─────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm p-4">
        {/* Top row: avatar + prompt input */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#386BFF] to-[#35D6E8] font-bold text-white text-xs">
            {getInitials(user?.name)}
          </div>
          <button
            onClick={() => setOpen(true)}
            className="flex-1 min-w-0 text-left rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-400 hover:border-[#386BFF] hover:bg-white transition select-none"
          >
            Share your knowledge, thoughts or ideas…
          </button>
          <button
            onClick={() => setOpen(true)}
            className="hidden sm:flex shrink-0 items-center gap-2 rounded-xl bg-[#386BFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2858E8] transition"
          >
            <PenLine size={14} />
            Post
          </button>
        </div>

        {/* Post type shortcuts — scroll on overflow, no wrapping overflow */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 -mx-1 px-1 scrollbar-none">
          {POST_TYPES.map(({ id, label, Icon, color }) => {
            const ts = TYPE_STYLES[color];
            return (
              <button
                key={id}
                type="button"
                onClick={() => { switchType(id); setOpen(true); }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${ts.chip} hover:opacity-80`}
              >
                <Icon size={11} />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Modal ────────────────────────────────────────────────────────── */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-10 bg-black/50 backdrop-blur-sm overflow-y-auto"
          onClick={handleClose}
        >
          <div
            className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl mb-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2">
                <div className={`h-7 w-7 rounded-lg ${s.activeBg} flex items-center justify-center`}>
                  <activeConfig.Icon size={14} className="text-white" />
                </div>
                <h2 className="text-base font-bold text-[#101B35]">
                  {activeConfig?.label} Post
                </h2>
              </div>
              <button
                onClick={handleClose}
                className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Type tabs — scroll on mobile */}
            <div className="flex gap-1.5 px-6 pt-4 pb-3 overflow-x-auto scrollbar-none border-b border-slate-50">
              {POST_TYPES.map(({ id, label, Icon, color }) => {
                const ts = TYPE_STYLES[color];
                const isAct = activeType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => switchType(id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition border ${
                      isAct
                        ? `${ts.activeBg} ${ts.activeText} border-transparent`
                        : `${ts.chip} hover:opacity-80`
                    }`}
                  >
                    <Icon size={11} />
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="px-6 pb-6 pt-4">
              {activeType === 'thought'    && <ThoughtForm    data={formData} onChange={setFormData} s={s} />}
              {activeType === 'note'       && <NoteForm       data={formData} onChange={setFormData} s={s} />}
              {activeType === 'quiz'       && <QuizForm       data={formData} onChange={setFormData} s={s} />}
              {activeType === 'project'    && <ProjectForm    data={formData} onChange={setFormData} s={s} />}
              {activeType === 'tutorial'   && <TutorialForm   data={formData} onChange={setFormData} s={s} />}
              {activeType === 'motivation' && <MotivationForm data={formData} onChange={setFormData} s={s} />}

              <div className="mt-5 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${s.activeBg}`}
                >
                  {submitting && <Loader2 size={14} className="animate-spin" />}
                  {submitting ? 'Publishing…' : 'Publish Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
