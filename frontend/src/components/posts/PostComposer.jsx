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
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createPost } from '../../services/postService';

// ── Post type config ────────────────────────────────────────────────────────

const POST_TYPES = [
  { id: 'thought',    label: 'Thought',    Icon: Lightbulb, color: 'blue'    },
  { id: 'note',       label: 'Note',       Icon: FileText,  color: 'emerald' },
  { id: 'quiz',       label: 'Quiz',       Icon: HelpCircle,color: 'violet'  },
  { id: 'project',    label: 'Project',    Icon: Code2,     color: 'orange'  },
  { id: 'tutorial',   label: 'Tutorial',   Icon: BookOpen,  color: 'cyan'    },
  { id: 'motivation', label: 'Motivation', Icon: Zap,       color: 'rose'    },
];

const TAB_STYLES = {
  blue:    { active: 'bg-blue-600 text-white',    inactive: 'text-blue-600 hover:bg-blue-50',    icon: 'text-blue-500'    },
  emerald: { active: 'bg-emerald-600 text-white', inactive: 'text-emerald-600 hover:bg-emerald-50', icon: 'text-emerald-500' },
  violet:  { active: 'bg-violet-600 text-white',  inactive: 'text-violet-600 hover:bg-violet-50', icon: 'text-violet-500'  },
  orange:  { active: 'bg-orange-500 text-white',  inactive: 'text-orange-500 hover:bg-orange-50', icon: 'text-orange-400'  },
  cyan:    { active: 'bg-cyan-500 text-white',    inactive: 'text-cyan-600 hover:bg-cyan-50',    icon: 'text-cyan-500'    },
  rose:    { active: 'bg-rose-600 text-white',    inactive: 'text-rose-600 hover:bg-rose-50',    icon: 'text-rose-500'    },
};

// ── Helpers ─────────────────────────────────────────────────────────────────

function parseTags(raw) {
  return [
    ...new Set(
      raw
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean),
    ),
  ];
}

function emptyQuestion() {
  return { text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' };
}

// ── Sub-forms ────────────────────────────────────────────────────────────────

function ThoughtForm({ data, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <textarea
          value={data.content}
          onChange={(e) => onChange({ ...data, content: e.target.value })}
          placeholder="What's on your mind?"
          maxLength={2000}
          rows={5}
          className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{data.content.length}/2000</p>
      </div>
      <input
        value={data.tags}
        onChange={(e) => onChange({ ...data, tags: e.target.value })}
        placeholder="Tags (comma-separated): React, AI, JavaScript"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-400"
      />
    </div>
  );
}

function NoteForm({ data, onChange }) {
  return (
    <div className="space-y-4">
      <input
        value={data.title}
        onChange={(e) => onChange({ ...data, title: e.target.value })}
        placeholder="Note title"
        maxLength={100}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-400"
      />
      <div>
        <textarea
          value={data.content}
          onChange={(e) => onChange({ ...data, content: e.target.value })}
          placeholder="Description / note body"
          maxLength={2000}
          rows={5}
          className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{data.content.length}/2000</p>
      </div>
      <input
        value={data.subject}
        onChange={(e) => onChange({ ...data, subject: e.target.value })}
        placeholder="Subject (e.g. Data Structures)"
        maxLength={50}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-400"
      />
      <input
        value={data.tags}
        onChange={(e) => onChange({ ...data, tags: e.target.value })}
        placeholder="Tags (comma-separated)"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-400"
      />
    </div>
  );
}

function QuizForm({ data, onChange }) {
  const updateQuestion = (idx, field, value) => {
    const updated = data.questions.map((q, i) =>
      i === idx ? { ...q, [field]: value } : q,
    );
    onChange({ ...data, questions: updated });
  };

  const updateOption = (qIdx, oIdx, value) => {
    const updated = data.questions.map((q, i) => {
      if (i !== qIdx) return q;
      const opts = [...q.options];
      opts[oIdx] = value;
      return { ...q, options: opts };
    });
    onChange({ ...data, questions: updated });
  };

  const addQuestion = () => {
    onChange({ ...data, questions: [...data.questions, emptyQuestion()] });
  };

  const removeQuestion = (idx) => {
    onChange({ ...data, questions: data.questions.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-4">
      <input
        value={data.title}
        onChange={(e) => onChange({ ...data, title: e.target.value })}
        placeholder="Quiz title"
        maxLength={100}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
      />
      <div>
        <textarea
          value={data.content}
          onChange={(e) => onChange({ ...data, content: e.target.value })}
          placeholder="Quiz description"
          maxLength={500}
          rows={3}
          className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{data.content.length}/500</p>
      </div>

      {data.questions.map((q, qIdx) => (
        <div key={qIdx} className="rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Question {qIdx + 1}
            </span>
            <button
              type="button"
              onClick={() => removeQuestion(qIdx)}
              className="rounded-lg p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
            >
              <Trash2 size={15} />
            </button>
          </div>
          <input
            value={q.text}
            onChange={(e) => updateQuestion(qIdx, 'text', e.target.value)}
            placeholder="Question text"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400"
          />
          <div className="grid grid-cols-2 gap-2">
            {q.options.map((opt, oIdx) => (
              <div key={oIdx} className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400">
                  {String.fromCharCode(65 + oIdx)}
                </span>
                <input
                  value={opt}
                  onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                  placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                  className="flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-violet-400"
                />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <label className="text-xs font-medium text-slate-600">Correct answer:</label>
            <select
              value={q.correctIndex}
              onChange={(e) => updateQuestion(qIdx, 'correctIndex', Number(e.target.value))}
              className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-violet-400"
            >
              {['A', 'B', 'C', 'D'].map((l, i) => (
                <option key={i} value={i}>{l}</option>
              ))}
            </select>
          </div>
          <textarea
            value={q.explanation}
            onChange={(e) => updateQuestion(qIdx, 'explanation', e.target.value)}
            placeholder="Explanation (optional)"
            rows={2}
            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-violet-400"
          />
        </div>
      ))}

      <button
        type="button"
        onClick={addQuestion}
        className="flex items-center gap-2 rounded-xl border border-dashed border-violet-300 px-4 py-2.5 text-sm font-medium text-violet-600 hover:bg-violet-50 transition w-full justify-center"
      >
        <Plus size={16} />
        Add Question
      </button>

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-slate-700">Difficulty:</label>
        <select
          value={data.difficulty}
          onChange={(e) => onChange({ ...data, difficulty: e.target.value })}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400"
        >
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      <input
        value={data.tags}
        onChange={(e) => onChange({ ...data, tags: e.target.value })}
        placeholder="Tags (comma-separated)"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
      />
    </div>
  );
}

function ProjectForm({ data, onChange }) {
  return (
    <div className="space-y-4">
      <input
        value={data.title}
        onChange={(e) => onChange({ ...data, title: e.target.value })}
        placeholder="Project title"
        maxLength={100}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400"
      />
      <div>
        <textarea
          value={data.content}
          onChange={(e) => onChange({ ...data, content: e.target.value })}
          placeholder="Project description"
          maxLength={1000}
          rows={4}
          className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{data.content.length}/1000</p>
      </div>
      <input
        value={data.techStack}
        onChange={(e) => onChange({ ...data, techStack: e.target.value })}
        placeholder="Tech stack (comma-separated): React, Node.js, MongoDB"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400"
      />
      <input
        value={data.githubUrl}
        onChange={(e) => onChange({ ...data, githubUrl: e.target.value })}
        placeholder="GitHub URL (optional)"
        type="url"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400"
      />
      <input
        value={data.liveUrl}
        onChange={(e) => onChange({ ...data, liveUrl: e.target.value })}
        placeholder="Live demo URL (optional)"
        type="url"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400"
      />
      <div>
        <textarea
          value={data.learningOutcomes}
          onChange={(e) => onChange({ ...data, learningOutcomes: e.target.value })}
          placeholder="What did you learn from this project?"
          maxLength={500}
          rows={3}
          className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{data.learningOutcomes.length}/500</p>
      </div>
      <input
        value={data.tags}
        onChange={(e) => onChange({ ...data, tags: e.target.value })}
        placeholder="Tags (comma-separated)"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-orange-400"
      />
    </div>
  );
}

function TutorialForm({ data, onChange }) {
  return (
    <div className="space-y-4">
      <input
        value={data.title}
        onChange={(e) => onChange({ ...data, title: e.target.value })}
        placeholder="Tutorial title"
        maxLength={100}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-cyan-400"
      />
      <div>
        <textarea
          value={data.content}
          onChange={(e) => onChange({ ...data, content: e.target.value })}
          placeholder="Tutorial content"
          maxLength={3000}
          rows={6}
          className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{data.content.length}/3000</p>
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">Code snippet (optional)</label>
        <textarea
          value={data.codeSnippet}
          onChange={(e) => onChange({ ...data, codeSnippet: e.target.value })}
          placeholder="Paste your code here..."
          maxLength={2000}
          rows={5}
          className="w-full resize-none rounded-xl border border-slate-200 bg-slate-900 p-4 text-sm text-green-400 font-mono outline-none focus:border-cyan-400"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{data.codeSnippet.length}/2000</p>
      </div>
      <input
        value={data.resourceLinks}
        onChange={(e) => onChange({ ...data, resourceLinks: e.target.value })}
        placeholder="Resource links (comma-separated URLs)"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-cyan-400"
      />
      <input
        value={data.tags}
        onChange={(e) => onChange({ ...data, tags: e.target.value })}
        placeholder="Tags (comma-separated)"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-cyan-400"
      />
    </div>
  );
}

function MotivationForm({ data, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <textarea
          value={data.content}
          onChange={(e) => onChange({ ...data, content: e.target.value })}
          placeholder="Share something inspiring..."
          maxLength={500}
          rows={4}
          className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{data.content.length}/500</p>
      </div>
      <input
        value={data.tags}
        onChange={(e) => onChange({ ...data, tags: e.target.value })}
        placeholder="Tags (comma-separated)"
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-rose-400"
      />
    </div>
  );
}

// ── Initial state per type ───────────────────────────────────────────────────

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
      return {
        content,
        tags,
        visibility: 'public',
        postType: 'note',
        typeData: { title: data.title.trim(), subject: data.subject.trim() },
      };

    case 'quiz': {
      const questions = data.questions.map((q) => ({
        text: q.text.trim(),
        options: q.options.map((o) => o.trim()),
        correctIndex: q.correctIndex,
        explanation: q.explanation.trim(),
      }));
      return {
        content,
        tags,
        visibility: 'public',
        postType: 'quiz',
        typeData: { title: data.title.trim(), difficulty: data.difficulty, questions },
      };
    }

    case 'project': {
      const techStack = data.techStack
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      return {
        content,
        tags,
        visibility: 'public',
        postType: 'project',
        typeData: {
          title: data.title.trim(),
          techStack,
          githubUrl: data.githubUrl.trim(),
          liveUrl: data.liveUrl.trim(),
          learningOutcomes: data.learningOutcomes.trim(),
        },
      };
    }

    case 'tutorial': {
      const resourceLinks = data.resourceLinks
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean);
      return {
        content,
        tags,
        visibility: 'public',
        postType: 'tutorial',
        typeData: {
          title: data.title.trim(),
          codeSnippet: data.codeSnippet.trim(),
          resourceLinks,
        },
      };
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

  if (['note', 'quiz', 'project', 'tutorial'].includes(typeId)) {
    if (!data.title?.trim()) return 'Please add a title.';
  }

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

  const switchType = (typeId) => {
    setActiveType(typeId);
    setFormData(initialData(typeId));
  };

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
    name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  const activeConfig = POST_TYPES.find((t) => t.id === activeType);
  const styles = TAB_STYLES[activeConfig?.color || 'blue'];

  return (
    <>
      {/* Composer trigger */}
      <div
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm cursor-pointer"
        onClick={() => setOpen(true)}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 text-sm">
            {getInitials(user?.name)}
          </div>
          <div className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-400 hover:border-blue-300 transition select-none">
            Share your knowledge, thoughts or ideas...
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 pl-13">
          {POST_TYPES.map(({ id, label, Icon, color }) => {
            const s = TAB_STYLES[color];
            return (
              <button
                key={id}
                type="button"
                onClick={(e) => { e.stopPropagation(); setActiveType(id); setFormData(initialData(id)); setOpen(true); }}
                className={`flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium ${s.inactive} transition`}
              >
                <Icon size={12} />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto"
          onClick={handleClose}
        >
          <div
            className="relative w-full max-w-2xl rounded-2xl bg-white shadow-xl my-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-lg font-bold text-slate-900">Create Post</h2>
              <button
                onClick={handleClose}
                className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X size={20} />
              </button>
            </div>

            {/* Type tabs */}
            <div className="flex flex-wrap gap-2 px-6 pt-4 pb-2">
              {POST_TYPES.map(({ id, label, Icon, color }) => {
                const s = TAB_STYLES[color];
                const isActive = activeType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => switchType(id)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition border ${
                      isActive ? `${s.active} border-transparent` : `border-slate-200 ${s.inactive}`
                    }`}
                  >
                    <Icon size={13} />
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="px-6 pb-6 pt-4">
              {activeType === 'thought'    && <ThoughtForm    data={formData} onChange={setFormData} />}
              {activeType === 'note'       && <NoteForm       data={formData} onChange={setFormData} />}
              {activeType === 'quiz'       && <QuizForm       data={formData} onChange={setFormData} />}
              {activeType === 'project'    && <ProjectForm    data={formData} onChange={setFormData} />}
              {activeType === 'tutorial'   && <TutorialForm   data={formData} onChange={setFormData} />}
              {activeType === 'motivation' && <MotivationForm data={formData} onChange={setFormData} />}

              <div className="mt-5 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${styles.active}`}
                >
                  {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
                  {submitting ? 'Publishing...' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
