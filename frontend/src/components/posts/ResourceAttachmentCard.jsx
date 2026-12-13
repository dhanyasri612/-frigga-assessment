import { useState, useEffect } from "react";
import {
  FileText,
  FileSpreadsheet,
  Presentation,
  FileArchive,
  FolderOpen,
  ExternalLink,
  GitBranch,
  Star,
  GitFork,
  Code2,
  Terminal,
  Copy,
  Check,
  Download,
  Eye,
  Play,
  Image as ImageIcon,
  Globe,
  Clock,
  Cpu,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { fetchProtectedFileBlobUrl } from "../../services/uploadService";
import {
  formatAttachmentType,
  formatBytes,
  getDomain,
  getYouTubeId,
} from "../../utils/format";

/* ── Shared pieces ─────────────────────────────────────────────────────────── */

function TypeTile({ icon: Icon }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-sunken text-ink-soft">
      <Icon size={17} aria-hidden="true" />
    </span>
  );
}

function ActionLink({ icon: Icon, children, ...rest }) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-semibold text-brand transition-colors hover:bg-brand-soft"
      {...rest}
    >
      <Icon size={13} aria-hidden="true" />
      {children}
    </button>
  );
}

function ProtectedMedia({ url, alt, type = "image" }) {
  const isProtected = Boolean(url?.startsWith("/api/"));
  const [blobSrc, setBlobSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isProtected) return undefined;

    let active = true;
    let objectUrl = null;
    fetchProtectedFileBlobUrl(url)
      .then((nextUrl) => {
        if (active) {
          objectUrl = nextUrl;
          setBlobSrc(nextUrl);
        } else {
          URL.revokeObjectURL(nextUrl);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, isProtected]);

  // Derived, so a new url never requires a synchronous state sync.
  const src = isProtected ? blobSrc : url;

  if (failed || !src) {
    return (
      <div className="flex h-40 items-center justify-center bg-surface-muted text-[12px] text-ink-faint">
        {failed ? "Preview unavailable" : "Loading media…"}
      </div>
    );
  }

  if (type === "video") {
    return (
      <video
        src={src}
        controls
        preload="metadata"
        className="max-h-80 w-full rounded-md bg-ink object-contain"
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt || "Resource image"}
      className="max-h-80 w-full rounded-md object-cover"
    />
  );
}

/* ── Attachment row ────────────────────────────────────────────────────────── */

export default function ResourceAttachmentCard({ attachment }) {
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [showFiles, setShowFiles] = useState(false);

  const kind = attachment.kind || "other";

  const handleCopyCode = () => {
    if (!attachment.code) return;
    navigator.clipboard?.writeText(attachment.code);
    setCopied(true);
    toast.success("Code copied!");
    setTimeout(() => setCopied(false), 1800);
  };

  const handleProtectedOpen = async (download = false) => {
    if (!attachment.url) return;
    if (!attachment.url.startsWith("/api/")) {
      window.open(attachment.url, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      setLoadingFile(true);
      const blobUrl = await fetchProtectedFileBlobUrl(attachment.url);
      if (download) {
        const anchor = document.createElement("a");
        anchor.href = blobUrl;
        anchor.download = attachment.fileName || attachment.title || "resource";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      } else {
        setPreviewUrl(blobUrl);
        setPreviewOpen(true);
      }
    } catch {
      toast.error("Unable to access this resource.");
    } finally {
      setLoadingFile(false);
    }
  };

  /* 1. Code snippet */
  if (kind === "code") {
    return (
      <div className="py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <TypeTile icon={Code2} />
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-ink">
                {attachment.title || "Code snippet"}
              </p>
              <p className="truncate text-[12px] text-ink-muted">
                {formatAttachmentType(attachment)}
                {attachment.description ? ` · ${attachment.description}` : ""}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-2 overflow-hidden rounded-md bg-ink">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-1.5">
            <span className="cm-code text-[10.5px] uppercase tracking-[0.08em] text-accent">
              {attachment.language || "code"}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-medium text-slate-300 transition-colors hover:text-white"
            >
              {copied ? <Check size={11} className="text-positive" /> : <Copy size={11} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="cm-code max-h-72 overflow-auto p-3 text-slate-100">
            <code>{attachment.code}</code>
          </pre>
        </div>
      </div>
    );
  }

  /* 2. DSA solution */
  if (kind === "dsa") {
    const dsa = attachment.dsa || {};
    return (
      <div className="py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <TypeTile icon={Terminal} />
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-ink">
                {dsa.problemTitle || attachment.title || "DSA solution"}
              </p>
              <p className="truncate text-[12px] text-ink-muted">
                {[dsa.platform, dsa.difficulty].filter(Boolean).join(" · ") || "Solution"}
              </p>
            </div>
          </div>
          {dsa.problemUrl && (
            <a
              href={dsa.problemUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-semibold text-brand transition-colors hover:bg-brand-soft"
            >
              Problem <ExternalLink size={12} aria-hidden="true" />
            </a>
          )}
        </div>

        {(dsa.timeComplexity || dsa.spaceComplexity) && (
          <div className="mt-2 flex flex-wrap gap-3 text-[11.5px] text-ink-muted">
            {dsa.timeComplexity && (
              <span className="inline-flex items-center gap-1">
                <Clock size={11} aria-hidden="true" /> Time {dsa.timeComplexity}
              </span>
            )}
            {dsa.spaceComplexity && (
              <span className="inline-flex items-center gap-1">
                <Cpu size={11} aria-hidden="true" /> Space {dsa.spaceComplexity}
              </span>
            )}
            {attachment.language && (
              <span className="cm-code uppercase text-ink-faint">{attachment.language}</span>
            )}
          </div>
        )}

        {dsa.approach && (
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">{dsa.approach}</p>
        )}

        {attachment.code && (
          <div className="mt-2 overflow-hidden rounded-md bg-ink">
            <div className="flex items-center justify-between px-3 py-1.5">
              <span className="cm-code text-[10.5px] uppercase tracking-[0.08em] text-accent">
                Solution
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 text-[11px] text-slate-300 transition-colors hover:text-white"
              >
                {copied ? <Check size={11} className="text-positive" /> : <Copy size={11} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="cm-code max-h-64 overflow-auto px-3 pb-3 text-slate-100">
              <code>{attachment.code}</code>
            </pre>
          </div>
        )}
      </div>
    );
  }

  /* 3. GitHub repository */
  if (kind === "github") {
    const gh = attachment.github || {};
    const repoUrl = gh.htmlUrl || attachment.url;
    const repoTitle = gh.fullName || attachment.title || repoUrl;
    const facts = [
      gh.language,
      typeof gh.stars === "number" ? `${gh.stars.toLocaleString()} stars` : null,
      typeof gh.forks === "number" ? `${gh.forks.toLocaleString()} forks` : null,
    ].filter(Boolean);

    return (
      <a
        href={repoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-start gap-3 py-3"
      >
        <TypeTile icon={GitBranch} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold text-ink transition-colors group-hover:text-brand">
            {repoTitle}
          </p>
          <p className="mt-0.5 cm-clamp-2 text-[12px] leading-relaxed text-ink-muted">
            {gh.description || attachment.description || "GitHub repository"}
          </p>
          {facts.length > 0 && (
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-ink-faint">
              {gh.language && (
                <span className="inline-flex items-center gap-1.5 font-medium text-ink-soft">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  {gh.language}
                </span>
              )}
              {typeof gh.stars === "number" && (
                <span className="inline-flex items-center gap-1">
                  <Star size={11} aria-hidden="true" /> {gh.stars.toLocaleString()}
                </span>
              )}
              {typeof gh.forks === "number" && (
                <span className="inline-flex items-center gap-1">
                  <GitFork size={11} aria-hidden="true" /> {gh.forks.toLocaleString()}
                </span>
              )}
            </p>
          )}
        </div>
        <ExternalLink
          size={14}
          className="mt-1 shrink-0 text-ink-faint transition-colors group-hover:text-brand"
          aria-hidden="true"
        />
      </a>
    );
  }

  /* 4. Image */
  if (kind === "image") {
    return (
      <div className="py-3">
        <div className="overflow-hidden rounded-md border border-line">
          <ProtectedMedia
            url={attachment.url}
            alt={attachment.title || attachment.fileName}
            type="image"
          />
        </div>
        {(attachment.title || attachment.description) && (
          <div className="mt-2 flex items-start gap-2">
            <ImageIcon size={13} className="mt-0.5 shrink-0 text-ink-faint" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-semibold text-ink">
                {attachment.title || attachment.fileName}
              </p>
              {attachment.description && (
                <p className="text-[12px] leading-relaxed text-ink-muted">
                  {attachment.description}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  /* 5. Video */
  if (kind === "video") {
    const youtubeId = getYouTubeId(attachment.url);
    return (
      <div className="py-3">
        {youtubeId ? (
          <a
            href={attachment.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative block overflow-hidden rounded-md border border-line"
          >
            <img
              src={`https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`}
              alt={attachment.title || "Video thumbnail"}
              className="max-h-72 w-full object-cover"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-ink/30 transition-colors group-hover:bg-ink/40">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-brand shadow-panel">
                <Play size={17} fill="currentColor" aria-hidden="true" />
              </span>
            </span>
          </a>
        ) : attachment.url?.startsWith("/api/") ? (
          <ProtectedMedia url={attachment.url} alt={attachment.title} type="video" />
        ) : (
          <a
            href={attachment.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-start gap-3"
          >
            <TypeTile icon={Play} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-semibold text-ink transition-colors group-hover:text-brand">
                {attachment.title || "Video resource"}
              </p>
              <p className="truncate text-[12px] text-ink-muted">{getDomain(attachment.url)}</p>
            </div>
            <ExternalLink size={14} className="mt-1 shrink-0 text-ink-faint" aria-hidden="true" />
          </a>
        )}

        {(attachment.title || attachment.description) && youtubeId && (
          <div className="mt-2">
            <p className="truncate text-[12.5px] font-semibold text-ink">
              {attachment.title || "Video"}
            </p>
            {attachment.description && (
              <p className="text-[12px] leading-relaxed text-ink-muted">{attachment.description}</p>
            )}
          </div>
        )}
      </div>
    );
  }

  /* 6. Folder structure */
  if (kind === "folder") {
    const folderMeta = attachment.folderMeta || {};
    const samples = Array.isArray(folderMeta.sampleFiles) ? folderMeta.sampleFiles : [];

    return (
      <div className="py-3">
        <div className="flex items-start gap-3">
          <TypeTile icon={FolderOpen} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold text-ink">
              {folderMeta.folderName || attachment.title || "Project folder"}
            </p>
            <p className="text-[12px] text-ink-muted">
              {folderMeta.fileCount || 0} files
              {folderMeta.totalSize ? ` · ${formatBytes(folderMeta.totalSize)}` : ""}
            </p>
            {attachment.description && (
              <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
                {attachment.description}
              </p>
            )}
          </div>
          {samples.length > 0 && (
            <button
              type="button"
              onClick={() => setShowFiles((value) => !value)}
              aria-expanded={showFiles}
              className="shrink-0 rounded-md px-1.5 py-1 text-[12px] font-semibold text-brand transition-colors hover:bg-brand-soft"
            >
              {showFiles ? "Hide files" : "Show files"}
            </button>
          )}
        </div>

        {showFiles && samples.length > 0 && (
          <div className="mt-2 max-h-32 overflow-y-auto rounded-md bg-surface-muted p-2">
            {samples.map((file) => (
              <p key={file} className="cm-code truncate py-0.5 text-[11px] text-ink-muted">
                {file}
              </p>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* 7. Web link */
  if (kind === "link") {
    return (
      <a
        href={attachment.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-start gap-3 py-3"
      >
        <TypeTile icon={Globe} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold text-ink transition-colors group-hover:text-brand">
            {attachment.title || getDomain(attachment.url)}
          </p>
          <p className="truncate text-[12px] text-ink-muted">{getDomain(attachment.url)}</p>
          {attachment.description && (
            <p className="mt-0.5 cm-clamp-2 text-[12px] leading-relaxed text-ink-soft">
              {attachment.description}
            </p>
          )}
        </div>
        <ExternalLink size={14} className="mt-1 shrink-0 text-ink-faint" aria-hidden="true" />
      </a>
    );
  }

  /* 8. Documents and archives */
  const extension = (attachment.fileExt || "").toLowerCase();
  const isPdf = extension === ".pdf";
  const isText = extension === ".txt" || extension === ".md" || extension === ".csv";
  const isSheet = extension === ".xls" || extension === ".xlsx";
  const isPresentation = extension === ".ppt" || extension === ".pptx";
  const isArchive = kind === "archive" || extension === ".zip";

  const IconComponent = isArchive
    ? FileArchive
    : isSheet
      ? FileSpreadsheet
      : isPresentation
        ? Presentation
        : FileText;

  const typeLabel = formatAttachmentType(attachment);
  const sizeLabel = formatBytes(attachment.fileSize);

  return (
    <>
      <div className="flex items-start gap-3 py-3">
        <TypeTile icon={IconComponent} />

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold text-ink">
            {attachment.title || attachment.fileName || "Document"}
          </p>
          <p className="text-[12px] text-ink-muted">
            {typeLabel}
            {sizeLabel ? ` · ${sizeLabel}` : ""}
          </p>
          {attachment.description && (
            <p className="mt-0.5 cm-clamp-2 text-[12px] leading-relaxed text-ink-soft">
              {attachment.description}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {(isPdf || isText) && attachment.url && (
            <ActionLink icon={Eye} onClick={() => handleProtectedOpen(false)} disabled={loadingFile}>
              <span className="sr-only sm:not-sr-only">Preview</span>
            </ActionLink>
          )}
          {attachment.url && (
            <ActionLink icon={Download} onClick={() => handleProtectedOpen(true)} disabled={loadingFile}>
              <span className="sr-only sm:not-sr-only">Download</span>
            </ActionLink>
          )}
        </div>
      </div>

      {previewOpen && previewUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/60 p-4"
          onClick={() => {
            setPreviewOpen(false);
            URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
          }}
        >
          <div
            className="flex h-[82vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-surface shadow-pop"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <p className="truncate text-[13px] font-semibold text-ink">
                {attachment.title || attachment.fileName}
              </p>
              <button
                type="button"
                onClick={() => {
                  setPreviewOpen(false);
                  URL.revokeObjectURL(previewUrl);
                  setPreviewUrl(null);
                }}
                aria-label="Close preview"
                className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
            <iframe
              src={previewUrl}
              title={attachment.fileName || "Document preview"}
              className="w-full flex-1 border-0 bg-surface-muted"
            />
          </div>
        </div>
      )}
    </>
  );
}
