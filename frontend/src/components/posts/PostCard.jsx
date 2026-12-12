import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  MoreHorizontal,
  Edit2,
  Trash2,
  GitBranch,
  ExternalLink,
  BookOpen,
  HelpCircle,
  Code2,
  Zap,
  FileText,
  Lightbulb,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';

// ── Type config ───────────────────────────────────────────────────────────────

const TYPE_CONFIG = {
  thought: {
    label: 'Thought',
    Icon: Lightbulb,
    badge: 'bg-blue-50 text-blue-700 border-blue-100',
    accent: 'border-l-blue-400',
  },
  note: {
    label: 'Note',
    Icon: FileText,
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    accent: 'border-l-emerald-400',
  },
  quiz: {
    label: 'Quiz',
    Icon: HelpCircle,
    badge: 'bg-violet-50 text-violet-700 border-violet-100',
    accent: 'border-l-violet-400',
  },
  project: {
    label: 'Project',
    Icon: Code2,
    badge: 'bg-orange-50 text-orange-600 border-orange-100',
    accent: 'border-l-orange-400',
  },
  tutorial: {
    label: 'Tutorial',
    Icon: BookOpen,
    badge: 'bg-cyan-50 text-cyan-700 border-cyan-100',
    accent: 'border-l-cyan-400',
  },
  motivation: {
    label: 'Motivation',
    Icon: Zap,
    badge: 'bg-rose-50 text-rose-600 border-rose-100',
    accent: 'border-l-rose-400',
  },
};

const AVATAR_PALETTE = [
  'bg-blue-100 text-blue-700',
  'bg-cyan-100 text-cyan-800',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function getInitials(name = 'U') {
  return (name || 'U').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

function avatarColor(name = '') {
  return AVATAR_PALETTE[(name?.charCodeAt(0) || 0) % AVATAR_PALETTE.length];
}

function formatRelative(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getHeadline(author) {
  const bio = author?.profile?.bio || '';
  if (!bio) return 'ConnectMinds Member';
  return bio.split('\n')[0].trim() || 'ConnectMinds Member';
}

// ── Type-specific preview panels ──────────────────────────────────────────────

function QuizPreview({ typeData }) {
  const count = typeData?.questions?.length || 0;
  const diff = typeData?.difficulty || 'medium';
  const diffColor = diff === 'easy' ? 'text-emerald-600 bg-emerald-50' : diff === 'hard' ? 'text-rose-600 bg-rose-50' : 'text-amber-600 bg-amber-50';

  return (
    <div className="mt-3 rounded-xl border border-violet-100 bg-violet-50/50 p-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <HelpCircle size={15} className="text-violet-500 shrink-0" />
        <span className="text-sm font-semibold text-violet-800 truncate">
          {typeData?.title || 'Quiz'}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-xs text-violet-600">{count} Q{count !== 1 ? 's' : ''}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${diffColor}`}>
          {diff.charAt(0).toUpperCase() + diff.slice(1)}
        </span>
      </div>
    </div>
  );
}

function ProjectPreview({ typeData }) {
  const tech = Array.isArray(typeData?.techStack) ? typeData.techStack : [];
  return (
    <div className="mt-3 rounded-xl border border-orange-100 bg-orange-50/50 p-3 space-y-2">
      {typeData?.title && (
        <p className="text-sm font-semibold text-orange-800 flex items-center gap-1.5">
          <Code2 size={13} className="text-orange-500 shrink-0" />
          {typeData.title}
        </p>
      )}
      {tech.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {tech.map((t) => (
            <span key={t} className="rounded-full bg-white border border-orange-200 px-2 py-0.5 text-xs font-medium text-orange-700">
              {t}
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-3 pt-0.5">
        {typeData?.githubUrl && (
          <a href={typeData.githubUrl} target="_blank" rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#386BFF] transition">
            <GitBranch size={12} /> GitHub
          </a>
        )}
        {typeData?.liveUrl && (
          <a href={typeData.liveUrl} target="_blank" rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#386BFF] transition">
            <ExternalLink size={12} /> Live Demo
          </a>
        )}
      </div>
    </div>
  );
}

function TutorialPreview({ typeData }) {
  if (!typeData?.title && !typeData?.codeSnippet) return null;
  return (
    <div className="mt-3 rounded-xl border border-cyan-100 bg-cyan-50/50 p-3 space-y-2">
      {typeData.title && (
        <p className="text-sm font-semibold text-cyan-800 flex items-center gap-1.5">
          <BookOpen size={13} className="text-cyan-500 shrink-0" />
          {typeData.title}
        </p>
      )}
      {typeData.codeSnippet && (
        <pre className="rounded-lg bg-[#0d1117] p-3 text-xs text-green-400 font-mono overflow-x-auto max-h-24 leading-relaxed">
          {typeData.codeSnippet.slice(0, 300)}{typeData.codeSnippet.length > 300 ? '\n…' : ''}
        </pre>
      )}
    </div>
  );
}

function NotePreview({ typeData }) {
  if (!typeData?.subject && !typeData?.title) return null;
  return (
    <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 py-2">
      <FileText size={13} className="text-emerald-500 shrink-0" />
      <span className="text-sm font-medium text-emerald-800">
        {typeData.subject || typeData.title}
      </span>
    </div>
  );
}

function MotivationAccent({ content }) {
  // Motivation posts get a large italic quote treatment
  if (!content) return null;
  return null; // handled via card top border accent
}

function TypePreview({ post }) {
  const { postType, typeData } = post;
  if (!typeData) return null;
  if (postType === 'quiz')       return <QuizPreview typeData={typeData} />;
  if (postType === 'project')    return <ProjectPreview typeData={typeData} />;
  if (postType === 'tutorial')   return <TutorialPreview typeData={typeData} />;
  if (postType === 'note')       return <NotePreview typeData={typeData} />;
  return null;
}

// ── Inline quiz attempt ───────────────────────────────────────────────────────

function QuizAttempt({ questions }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  if (!questions?.length) return null;

  const handleSubmit = () => {
    let correct = 0;
    questions.forEach((q, i) => { if (answers[i] === q.correctIndex) correct++; });
    setScore(correct);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="mt-3 rounded-xl border border-violet-200 bg-white p-4 space-y-3">
        <div className="flex items-center gap-2">
          {score === questions.length ? (
            <CheckCircle2 size={18} className="text-emerald-500" />
          ) : (
            <XCircle size={18} className="text-rose-500" />
          )}
          <p className="font-bold text-[#101B35]">
            Score: {score}/{questions.length}
          </p>
        </div>
        {questions.map((q, i) => (
          <div key={i} className="text-xs space-y-1">
            <p className="font-semibold text-slate-700">{i + 1}. {q.text}</p>
            <p className={answers[i] === q.correctIndex ? 'text-emerald-600' : 'text-rose-500'}>
              Your answer: {q.options[answers[i]] ?? 'No answer'} {answers[i] === q.correctIndex ? '✓' : '✗'}
            </p>
            {answers[i] !== q.correctIndex && (
              <p className="text-emerald-600">Correct: {q.options[q.correctIndex]}</p>
            )}
            {q.explanation && <p className="text-slate-500 italic">{q.explanation}</p>}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-violet-200 bg-white p-4 space-y-3">
      {questions.slice(0, 3).map((q, i) => (
        <div key={i} className="space-y-2">
          <p className="text-sm font-semibold text-[#101B35]">{i + 1}. {q.text}</p>
          <div className="grid grid-cols-2 gap-1.5">
            {q.options.map((opt, j) => (
              <button
                key={j}
                type="button"
                onClick={() => setAnswers((prev) => ({ ...prev, [i]: j }))}
                className={`rounded-lg border px-3 py-2 text-xs text-left transition ${
                  answers[i] === j
                    ? 'border-violet-500 bg-violet-50 text-violet-700 font-semibold'
                    : 'border-slate-200 text-slate-600 hover:border-violet-300 hover:bg-violet-50'
                }`}
              >
                <span className="font-bold mr-1">{String.fromCharCode(65 + j)}.</span>
                {opt}
              </button>
            ))}
          </div>
        </div>
      ))}
      {questions.length > 3 && (
        <p className="text-xs text-slate-400">+{questions.length - 3} more questions</p>
      )}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={Object.keys(answers).length < Math.min(questions.length, 3)}
        className="rounded-xl bg-violet-600 px-5 py-2 text-xs font-semibold text-white hover:bg-violet-700 transition disabled:opacity-40"
      >
        Submit Quiz
      </button>
    </div>
  );
}

// ── Main PostCard ─────────────────────────────────────────────────────────────

export default function PostCard({
  post,
  currentUser,
  onLike,
  onSave,
  onDelete,
  onEdit,
  onToggleComments,
  isLiked,
  isSaved,
}) {
  const [expanded, setExpanded] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);

  const authorId = post.author?._id ?? post.author?.id;
  const userId   = currentUser?._id ?? currentUser?.id;
  const isAuthor = authorId && userId && String(authorId) === String(userId);

  const content     = post.content || '';
  const isLong      = content.length > 220;
  const displayText = isLong && !expanded ? content.slice(0, 220) + '…' : content;

  const typeConf    = TYPE_CONFIG[post.postType] || TYPE_CONFIG.thought;
  const TypeIcon    = typeConf.Icon;
  const likesCount  = post.likesCount ?? post.likes?.length ?? 0;
  const commentsCount = post.commentsCount || 0;

  const isMotivation = post.postType === 'motivation';

  const handleShare = async () => {
    const url = `${window.location.origin}/post/${post._id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied!');
    } catch {
      toast.error('Unable to copy link.');
    }
  };

  return (
    <article className={`rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden border-l-4 ${typeConf.accent}`}>
      {/* Motivation special header */}
      {isMotivation && (
        <div className="bg-gradient-to-r from-rose-50 to-orange-50 px-5 pt-4 pb-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-500 uppercase tracking-widest">
            <Zap size={11} />
            Motivation
          </div>
        </div>
      )}

      <div className="p-5">
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div className="shrink-0">
            {post.author?.profile?.avatar ? (
              <Link to={`/profile/${authorId}`}>
                <img
                  src={post.author.profile.avatar}
                  alt={post.author.name}
                  className="h-10 w-10 rounded-full object-cover ring-2 ring-white"
                />
              </Link>
            ) : (
              <Link to={`/profile/${authorId}`}>
                <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm ring-2 ring-white ${avatarColor(post.author?.name)}`}>
                  {getInitials(post.author?.name)}
                </div>
              </Link>
            )}
          </div>

          {/* Author info */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to={`/profile/${authorId}`}
                className="font-bold text-[#101B35] text-sm hover:text-[#386BFF] transition leading-tight"
              >
                {post.author?.name || 'ConnectMinds Member'}
              </Link>
              {/* Type badge — not shown for motivation (has header) */}
              {!isMotivation && (
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${typeConf.badge}`}>
                  <TypeIcon size={10} />
                  {typeConf.label}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 truncate mt-0.5">{getHeadline(post.author)}</p>
            <p className="text-xs text-slate-300 mt-0.5">{formatRelative(post.createdAt)}</p>
          </div>

          {/* Author actions */}
          {isAuthor && (
            <div className="relative shrink-0">
              <button
                onClick={(e) => { e.stopPropagation(); setDropdownOpen((v) => !v); }}
                className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                aria-label="Post options"
              >
                <MoreHorizontal size={17} />
              </button>
              {dropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)} />
                  <div className="absolute right-0 mt-1 w-36 rounded-xl border border-slate-100 bg-white shadow-lg py-1 z-20">
                    <button
                      onClick={() => { setDropdownOpen(false); onEdit?.(post); }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                    >
                      <Edit2 size={13} />
                      Edit
                    </button>
                    <button
                      onClick={() => { setDropdownOpen(false); onDelete?.(post._id); }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm text-rose-500 hover:bg-rose-50 transition"
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* ── Content ────────────────────────────────────────────────────── */}
        <div className="mt-3">
          {isMotivation ? (
            <blockquote className="italic text-base text-slate-700 leading-relaxed font-medium border-l-4 border-rose-200 pl-4 py-1">
              "{displayText}"
            </blockquote>
          ) : (
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words overflow-wrap-anywhere">
              {displayText}
            </p>
          )}
          {isLong && (
            <button
              onClick={() => setExpanded((v) => !v)}
              className="mt-1.5 text-xs font-semibold text-[#386BFF] hover:underline"
            >
              {expanded ? 'See less' : 'See more'}
            </button>
          )}
        </div>

        {/* ── Type-specific preview ───────────────────────────────────────── */}
        <TypePreview post={post} />

        {/* ── Quiz attempt ────────────────────────────────────────────────── */}
        {post.postType === 'quiz' && post.typeData?.questions?.length > 0 && (
          <>
            {!showQuiz ? (
              <button
                onClick={() => setShowQuiz(true)}
                className="mt-3 flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100 transition"
              >
                <HelpCircle size={13} />
                Attempt this quiz
              </button>
            ) : (
              <QuizAttempt questions={post.typeData.questions} />
            )}
          </>
        )}

        {/* ── Tags ────────────────────────────────────────────────────────── */}
        {post.tags?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-[#EEF3FF] px-2.5 py-0.5 text-xs font-medium text-[#386BFF]">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* ── Action bar ──────────────────────────────────────────────────── */}
        <div className="mt-4 pt-3 border-t border-slate-50 flex items-center gap-0.5">
          {/* Like */}
          <button
            onClick={() => onLike?.(post._id)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isLiked ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500 hover:bg-rose-50'
            }`}
          >
            <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
            <span className="text-xs">{likesCount}</span>
          </button>

          {/* Comments */}
          <button
            onClick={() => onToggleComments?.(post._id)}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 hover:text-[#386BFF] hover:bg-blue-50 transition"
          >
            <MessageCircle size={16} />
            <span className="text-xs">{commentsCount}</span>
          </button>

          {/* Save */}
          <button
            onClick={() => onSave?.(post._id)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isSaved ? 'text-[#386BFF]' : 'text-slate-400 hover:text-[#386BFF] hover:bg-blue-50'
            }`}
            aria-label={isSaved ? 'Unsave post' : 'Save post'}
          >
            <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
          </button>

          {/* Share */}
          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
            aria-label="Copy link"
          >
            <Share2 size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}
