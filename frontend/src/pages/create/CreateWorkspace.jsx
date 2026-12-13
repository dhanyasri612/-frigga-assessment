import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  UploadCloud,
  FolderUp,
  Link2,
  GitBranch,
  Code2,
  Terminal,
  Video,
  ArrowUp,
  ArrowDown,
  Trash2,
  Globe,
  Users,
  Orbit,
  Save,
  Send,
  Loader2,
  Plus,
  Settings2,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";

import { createPost, updatePost, getDraftPosts } from "../../services/postService";
import { uploadFiles, fetchGithubRepoMeta } from "../../services/uploadService";
import { listCircles } from "../../services/circleService";
import ResourceAttachmentCard from "../../components/posts/ResourceAttachmentCard";

import PageIntro from "../../components/ui/PageIntro";
import Surface from "../../components/ui/Surface";
import Sheet from "../../components/ui/Sheet";
import Button, { IconButton } from "../../components/ui/Button";
import SegmentedTabs from "../../components/ui/SegmentedTabs";
import Chip from "../../components/ui/Chip";
import { Field, SelectInput, TextArea, TextInput } from "../../components/ui/Field";

const LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "cpp",
  "java",
  "go",
  "rust",
  "sql",
  "bash",
  "html",
  "css",
];

const VISIBILITY_ITEMS = [
  { id: "public", label: "Public" },
  { id: "followers", label: "Followers" },
  { id: "circle", label: "Circle" },
];

function makeId() {
  return `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function CreateWorkspace() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const draftId = searchParams.get("draftId");
  const preselectedCircle = searchParams.get("circleId") || "";

  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [visibility, setVisibility] = useState(preselectedCircle ? "circle" : "public");
  const [circleId, setCircleId] = useState(preselectedCircle);
  const [myCircles, setMyCircles] = useState([]);

  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [builderTab, setBuilderTab] = useState("upload");
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [linkDesc, setLinkDesc] = useState("");
  const [linkAsVideo, setLinkAsVideo] = useState(false);

  const [ghUrl, setGhUrl] = useState("");
  const [ghDesc, setGhDesc] = useState("");
  const [fetchingGh, setFetchingGh] = useState(false);

  const [codeTitle, setCodeTitle] = useState("");
  const [codeLang, setCodeLang] = useState("javascript");
  const [codeBody, setCodeBody] = useState("");
  const [codeDesc, setCodeDesc] = useState("");

  const [dsaTitle, setDsaTitle] = useState("");
  const [dsaPlatform, setDsaPlatform] = useState("LeetCode");
  const [dsaDiff, setDsaDiff] = useState("Medium");
  const [dsaUrl, setDsaUrl] = useState("");
  const [dsaTime, setDsaTime] = useState("");
  const [dsaSpace, setDsaSpace] = useState("");
  const [dsaApproach, setDsaApproach] = useState("");
  const [dsaLang, setDsaLang] = useState("cpp");
  const [dsaCode, setDsaCode] = useState("");

  useEffect(() => {
    listCircles({ mine: "true" })
      .then((res) => setMyCircles(res.data?.circles || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!draftId) return;
    getDraftPosts(1)
      .then((res) => {
        const found = (res.data?.posts || []).find((post) => post._id === draftId);
        if (found) {
          setTitle(found.title || "");
          setDescription(found.description || "");
          setContent(found.content || "");
          setTagsInput((found.tags || []).join(", "));
          setVisibility(found.visibility || "public");
          setCircleId(found.circle || "");
          setAttachments(found.attachments || []);
        }
      })
      .catch(() => {});
  }, [draftId]);

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    if (attachments.length + files.length > 15) {
      toast.error("Maximum 15 attachments per post.");
      return;
    }

    try {
      setUploading(true);
      const visibilityForUpload = visibility === "followers" ? "followers" : "public";
      const res = await uploadFiles(files, visibilityForUpload);
      const uploaded = res.data?.files || [];
      const mapped = uploaded.map((file, index) => ({
        id: makeId(),
        kind: file.kind === "code" ? "document" : file.kind || "other",
        title: file.fileName,
        description: "",
        url: file.url,
        fileId: file.fileId || file._id,
        fileName: file.fileName,
        fileExt: file.fileExt,
        fileSize: file.fileSize,
        mimeType: file.mimeType,
        order: attachments.length + index,
      }));
      setAttachments((previous) => [...previous, ...mapped]);
      toast.success(`${mapped.length} file(s) attached.`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to upload file(s).");
    } finally {
      setUploading(false);
    }
  };

  const handleFolderSelected = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const firstPath = files[0].webkitRelativePath || files[0].name;
    const folderName = firstPath.includes("/") ? firstPath.split("/")[0] : "Project folder";
    const totalSize = files.reduce((sum, file) => sum + (file.size || 0), 0);
    const sampleFiles = files.slice(0, 15).map((file) => file.webkitRelativePath || file.name);

    setAttachments((previous) => [
      ...previous,
      {
        id: makeId(),
        kind: "folder",
        title: folderName,
        description: `${files.length} files in folder`,
        folderMeta: {
          folderName,
          fileCount: files.length,
          totalSize,
          sampleFiles,
        },
        order: previous.length,
      },
    ]);
    toast.success(`Folder "${folderName}" (${files.length} files) attached.`);
  };

  const handleAddLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      toast.error("Enter a valid URL.");
      return;
    }
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    setAttachments((previous) => [
      ...previous,
      {
        id: makeId(),
        kind: linkAsVideo ? "video" : "link",
        title: linkTitle.trim() || normalized,
        description: linkDesc.trim(),
        url: normalized,
        order: previous.length,
      },
    ]);
    setLinkUrl("");
    setLinkTitle("");
    setLinkDesc("");
    toast.success(linkAsVideo ? "Video link attached." : "Web resource attached.");
  };

  const handleAddGithub = async () => {
    const trimmed = ghUrl.trim();
    if (!trimmed) {
      toast.error("Enter a GitHub repository URL.");
      return;
    }
    try {
      setFetchingGh(true);
      const res = await fetchGithubRepoMeta(trimmed);
      const meta = res.data;
      setAttachments((previous) => [
        ...previous,
        {
          id: makeId(),
          kind: "github",
          title: meta.fullName || trimmed,
          description: ghDesc.trim() || meta.description || "",
          url: meta.htmlUrl || trimmed,
          github: {
            owner: meta.owner || "",
            repo: meta.repo || "",
            fullName: meta.fullName || "",
            description: meta.description || "",
            stars: meta.stars ?? null,
            forks: meta.forks ?? null,
            language: meta.language || "",
            topics: meta.topics || [],
            htmlUrl: meta.htmlUrl || trimmed,
          },
          order: previous.length,
        },
      ]);
      setGhUrl("");
      setGhDesc("");
      toast.success("GitHub repository attached.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid GitHub repository URL.");
    } finally {
      setFetchingGh(false);
    }
  };

  const handleAddCode = () => {
    if (!codeBody.trim()) {
      toast.error("Paste or write a code snippet first.");
      return;
    }
    setAttachments((previous) => [
      ...previous,
      {
        id: makeId(),
        kind: "code",
        title: codeTitle.trim() || `${codeLang} snippet`,
        description: codeDesc.trim(),
        language: codeLang,
        code: codeBody,
        order: previous.length,
      },
    ]);
    setCodeTitle("");
    setCodeBody("");
    setCodeDesc("");
    toast.success("Code snippet attached.");
  };

  const handleAddDsa = () => {
    if (!dsaTitle.trim()) {
      toast.error("Enter the DSA problem title.");
      return;
    }
    setAttachments((previous) => [
      ...previous,
      {
        id: makeId(),
        kind: "dsa",
        title: dsaTitle.trim(),
        description: dsaApproach.trim(),
        language: dsaLang,
        code: dsaCode,
        dsa: {
          problemTitle: dsaTitle.trim(),
          platform: dsaPlatform.trim(),
          difficulty: dsaDiff,
          problemUrl: dsaUrl.trim(),
          approach: dsaApproach.trim(),
          timeComplexity: dsaTime.trim(),
          spaceComplexity: dsaSpace.trim(),
        },
        order: previous.length,
      },
    ]);
    setDsaTitle("");
    setDsaUrl("");
    setDsaTime("");
    setDsaSpace("");
    setDsaApproach("");
    setDsaCode("");
    toast.success("DSA solution attached.");
  };

  const moveAttachment = (index, direction) => {
    setAttachments((previous) => {
      const next = [...previous];
      const target = index + direction;
      if (target < 0 || target >= next.length) return previous;
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((item, position) => ({ ...item, order: position }));
    });
  };

  const removeAttachment = (id) => {
    setAttachments((previous) => previous.filter((attachment) => attachment.id !== id));
  };

  const updateAttachmentDesc = (id, desc) => {
    setAttachments((previous) =>
      previous.map((attachment) =>
        attachment.id === id ? { ...attachment, description: desc } : attachment,
      ),
    );
  };

  const handleSubmit = async (status = "active") => {
    if (!title.trim() && !content.trim() && attachments.length === 0) {
      toast.error("Add a title, explanation, or at least one resource.");
      return;
    }
    if (visibility === "circle" && !circleId) {
      toast.error("Please select a Circle for circle-only visibility.");
      return;
    }

    const tags = [
      ...new Set(
        tagsInput
          .split(",")
          .map((tag) => tag.trim().replace(/^#/, ""))
          .filter(Boolean),
      ),
    ].slice(0, 10);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      content: content.trim(),
      attachments: attachments.map((attachment, index) => ({ ...attachment, order: index })),
      tags,
      visibility,
      circle: visibility === "circle" ? circleId : null,
      status,
      postType: "knowledge",
    };

    try {
      setSubmitting(true);
      if (draftId) {
        await updatePost(draftId, payload);
      } else {
        await createPost(payload);
      }
      toast.success(
        status === "draft" ? "Saved to Library drafts!" : "Knowledge post published!",
      );
      navigate(status === "draft" ? "/saved?tab=drafts" : "/feed");
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to save knowledge post.");
    } finally {
      setSubmitting(false);
    }
  };

  const tagList = tagsInput
    .split(",")
    .map((tag) => tag.trim().replace(/^#/, ""))
    .filter(Boolean);

  const visibilityLabel =
    VISIBILITY_ITEMS.find((item) => item.id === visibility)?.label || "Public";
  const targetCircle = myCircles.find((circle) => circle._id === circleId);

  const builderTabs = [
    { id: "upload", label: "Files", Icon: UploadCloud },
    { id: "link", label: "Link / video", Icon: Link2 },
    { id: "github", label: "GitHub", Icon: GitBranch },
    { id: "code", label: "Code", Icon: Code2 },
    { id: "dsa", label: "DSA", Icon: Terminal },
  ];

  return (
    <div>
      <PageIntro
        backTo="/feed"
        backLabel="Knowledge stream"
        title={draftId ? "Edit draft" : "Create"}
        description="Write what you learned, attach the material that supports it, then publish."
        actions={
          <>
            <Button
              variant="secondary"
              icon={Save}
              onClick={() => handleSubmit("draft")}
              disabled={submitting}
            >
              Save draft
            </Button>
            <Button
              variant="primary"
              icon={Send}
              onClick={() => handleSubmit("active")}
              loading={submitting}
            >
              Publish
            </Button>
          </>
        }
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start xl:gap-8">
        {/* Writing column */}
        <div className="min-w-0">
          <Surface className="space-y-5">
            <div>
              <label htmlFor="contribution-title" className="sr-only">
                Title
              </label>
              <input
                id="contribution-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={200}
                placeholder="Title"
                className="w-full border-b border-line bg-transparent pb-2.5 font-display text-[22px] font-extrabold tracking-tight text-ink outline-none transition-colors placeholder:font-semibold placeholder:text-ink-faint focus:border-brand sm:text-[26px]"
              />
            </div>

            <div>
              <label htmlFor="contribution-summary" className="sr-only">
                Short summary
              </label>
              <input
                id="contribution-summary"
                type="text"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                placeholder="One line on what a reader gets from this"
                className="w-full border-0 bg-transparent text-[14.5px] leading-relaxed text-ink-soft outline-none placeholder:text-ink-faint"
              />
            </div>

            <div className="border-t border-line pt-4">
              <div className="mb-2 flex items-baseline justify-between">
                <label htmlFor="contribution-body" className="text-[12.5px] font-semibold text-ink-soft">
                  Explanation and notes
                </label>
                <span className="text-[11.5px] text-ink-faint">{content.length}/15,000</span>
              </div>
              <textarea
                id="contribution-body"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                maxLength={15000}
                rows={16}
                placeholder="Explain the concept, the architecture decision, the walkthrough, or the insight. Plain text is fine — write it the way you would explain it to a teammate."
                className="min-h-[380px] w-full resize-y border-0 bg-transparent text-[15px] leading-[1.75] text-ink-soft outline-none placeholder:text-ink-faint"
              />
            </div>
          </Surface>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-muted">
                {visibility === "public" ? (
                  <Globe size={13} aria-hidden="true" />
                ) : visibility === "followers" ? (
                  <Users size={13} aria-hidden="true" />
                ) : (
                  <Orbit size={13} aria-hidden="true" />
                )}
                {visibilityLabel}
                {visibility === "circle" && targetCircle ? ` · ${targetCircle.name}` : ""}
              </span>
              {tagList.length > 0 && (
                <span className="text-[12.5px] text-ink-faint">
                  · {tagList.length} {tagList.length === 1 ? "topic" : "topics"}
                </span>
              )}
            </div>

            <Button
              variant="secondary"
              size="sm"
              icon={Settings2}
              onClick={() => setSettingsOpen(true)}
            >
              Publication settings
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {tagList.slice(0, 10).map((tag) => (
              <Chip key={tag} tone="quiet" size="sm">
                {tag}
              </Chip>
            ))}
          </div>
        </div>

        {/* Resource manifest */}
        <aside className="min-w-0 xl:sticky xl:top-[6.5rem]">
          <Surface padded={false} className="p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[13px] font-semibold text-ink">Resources</h2>
              <span className="text-[11.5px] text-ink-faint">{attachments.length}/15</span>
            </div>

            {attachments.length === 0 ? (
              <p className="mt-3 text-[12.5px] leading-relaxed text-ink-muted">
                No resources attached yet. Files, links, repositories, code and DSA solutions all
                live in one contribution.
              </p>
            ) : (
              <div className="mt-2 divide-y divide-line">
                {attachments.map((attachment, index) => (
                  <div key={attachment.id} className="py-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-ink-faint">
                        {index + 1} · {attachment.kind}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <IconButton
                          label="Move resource up"
                          icon={ArrowUp}
                          size="sm"
                          disabled={index === 0}
                          onClick={() => moveAttachment(index, -1)}
                        />
                        <IconButton
                          label="Move resource down"
                          icon={ArrowDown}
                          size="sm"
                          disabled={index === attachments.length - 1}
                          onClick={() => moveAttachment(index, 1)}
                        />
                        <IconButton
                          label="Remove resource"
                          icon={Trash2}
                          size="sm"
                          onClick={() => removeAttachment(attachment.id)}
                          className="hover:bg-danger-soft hover:text-danger"
                        />
                      </div>
                    </div>

                    <ResourceAttachmentCard attachment={attachment} />

                    <input
                      type="text"
                      value={attachment.description || ""}
                      onChange={(event) => updateAttachmentDesc(attachment.id, event.target.value)}
                      placeholder="Note for this resource"
                      aria-label={`Note for ${attachment.title || "resource"}`}
                      className="mt-1 w-full rounded-sm border border-line bg-surface px-2 py-1 text-[11.5px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-brand"
                    />
                  </div>
                ))}
              </div>
            )}

            <Button
              variant="secondary"
              size="sm"
              fullWidth
              icon={Plus}
              className="mt-3"
              onClick={() => setResourcesOpen(true)}
            >
              Add resources
            </Button>
          </Surface>
        </aside>
      </div>

      {/* Add resources sheet */}
      <Sheet
        open={resourcesOpen}
        onClose={() => setResourcesOpen(false)}
        title="Add resources"
        description="Attach what supports the explanation. Up to 15 resources per contribution."
        footer={
          <Button variant="primary" fullWidth onClick={() => setResourcesOpen(false)}>
            Done
          </Button>
        }
      >
        <div className="flex flex-wrap gap-1.5">
          {builderTabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setBuilderTab(id)}
              aria-pressed={builderTab === id}
              className={[
                "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-semibold",
                "transition-colors duration-150",
                builderTab === id
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink",
              ].join(" ")}
            >
              <Icon size={13} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          {builderTab === "upload" && (
            <div className="space-y-3">
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                  handleFilesSelected(event.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={[
                  "cursor-pointer rounded-md border border-dashed p-6 text-center transition-colors",
                  dragActive
                    ? "border-brand bg-brand-soft"
                    : "border-line-strong bg-surface-muted hover:border-brand/60",
                ].join(" ")}
              >
                {uploading ? (
                  <Loader2 size={24} className="mx-auto animate-spin text-brand" aria-hidden="true" />
                ) : (
                  <UploadCloud size={24} className="mx-auto text-ink-muted" aria-hidden="true" />
                )}
                <p className="mt-2 text-[13px] font-semibold text-ink">
                  {uploading ? "Uploading…" : "Drop files here or browse"}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">
                  PDF, DOCX, PPTX, XLSX, TXT, ZIP, images and video. 15 MB per file.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    handleFilesSelected(event.target.files);
                    event.target.value = "";
                  }}
                />
              </div>

              <Button
                variant="secondary"
                fullWidth
                icon={FolderUp}
                onClick={() => folderInputRef.current?.click()}
              >
                Attach project folder
              </Button>
              <input
                ref={folderInputRef}
                type="file"
                webkitdirectory=""
                directory=""
                multiple
                className="hidden"
                onChange={(event) => {
                  handleFolderSelected(event.target.files);
                  event.target.value = "";
                }}
              />
            </div>
          )}

          {builderTab === "link" && (
            <div className="space-y-3">
              <Field label="URL" htmlFor="link-url">
                <TextInput
                  id="link-url"
                  type="url"
                  value={linkUrl}
                  onChange={(event) => setLinkUrl(event.target.value)}
                  placeholder="https://react.dev/learn"
                />
              </Field>
              <Field label="Title" htmlFor="link-title">
                <TextInput
                  id="link-title"
                  value={linkTitle}
                  onChange={(event) => setLinkTitle(event.target.value)}
                  placeholder="Official React docs"
                />
              </Field>
              <Field label="Why it helps" htmlFor="link-desc">
                <TextInput
                  id="link-desc"
                  value={linkDesc}
                  onChange={(event) => setLinkDesc(event.target.value)}
                  placeholder="Optional note"
                />
              </Field>
              <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-ink-soft">
                <input
                  type="checkbox"
                  checked={linkAsVideo}
                  onChange={(event) => setLinkAsVideo(event.target.checked)}
                  className="accent-brand"
                />
                <Video size={13} className="text-ink-muted" aria-hidden="true" />
                Treat as a video URL (shows a thumbnail)
              </label>
              <Button variant="primary" fullWidth icon={Plus} onClick={handleAddLink}>
                Attach {linkAsVideo ? "video" : "link"}
              </Button>
            </div>
          )}

          {builderTab === "github" && (
            <div className="space-y-3">
              <Field label="Repository URL" htmlFor="gh-url">
                <TextInput
                  id="gh-url"
                  type="url"
                  value={ghUrl}
                  onChange={(event) => setGhUrl(event.target.value)}
                  placeholder="https://github.com/owner/repository"
                />
              </Field>
              <Field label="Note" htmlFor="gh-desc">
                <TextInput
                  id="gh-desc"
                  value={ghDesc}
                  onChange={(event) => setGhDesc(event.target.value)}
                  placeholder="Optional note about the repository"
                />
              </Field>
              <Button
                variant="primary"
                fullWidth
                icon={GitBranch}
                loading={fetchingGh}
                onClick={handleAddGithub}
              >
                Attach repository
              </Button>
            </div>
          )}

          {builderTab === "code" && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Snippet title" htmlFor="code-title">
                  <TextInput
                    id="code-title"
                    value={codeTitle}
                    onChange={(event) => setCodeTitle(event.target.value)}
                    placeholder="debounce hook"
                  />
                </Field>
                <Field label="Language" htmlFor="code-lang">
                  <SelectInput
                    id="code-lang"
                    value={codeLang}
                    onChange={(event) => setCodeLang(event.target.value)}
                  >
                    {LANGUAGES.map((language) => (
                      <option key={language} value={language}>
                        {language}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              </div>
              <Field label="Code" htmlFor="code-body">
                <textarea
                  id="code-body"
                  value={codeBody}
                  onChange={(event) => setCodeBody(event.target.value)}
                  rows={7}
                  placeholder="// Paste the snippet"
                  className="cm-code w-full rounded-md border border-line bg-ink p-3 text-slate-100 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
                />
              </Field>
              <Field label="Explanation" htmlFor="code-desc">
                <TextInput
                  id="code-desc"
                  value={codeDesc}
                  onChange={(event) => setCodeDesc(event.target.value)}
                  placeholder="What this snippet does"
                />
              </Field>
              <Button variant="primary" fullWidth icon={Plus} onClick={handleAddCode}>
                Attach snippet
              </Button>
            </div>
          )}

          {builderTab === "dsa" && (
            <div className="space-y-3">
              <Field label="Problem title" htmlFor="dsa-title">
                <TextInput
                  id="dsa-title"
                  value={dsaTitle}
                  onChange={(event) => setDsaTitle(event.target.value)}
                  placeholder="LRU cache"
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Platform" htmlFor="dsa-platform">
                  <TextInput
                    id="dsa-platform"
                    value={dsaPlatform}
                    onChange={(event) => setDsaPlatform(event.target.value)}
                    placeholder="LeetCode"
                  />
                </Field>
                <Field label="Difficulty" htmlFor="dsa-diff">
                  <SelectInput
                    id="dsa-diff"
                    value={dsaDiff}
                    onChange={(event) => setDsaDiff(event.target.value)}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </SelectInput>
                </Field>
              </div>
              <Field label="Problem URL" htmlFor="dsa-url">
                <TextInput
                  id="dsa-url"
                  type="url"
                  value={dsaUrl}
                  onChange={(event) => setDsaUrl(event.target.value)}
                  placeholder="https://leetcode.com/problems/…"
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Time complexity" htmlFor="dsa-time">
                  <TextInput
                    id="dsa-time"
                    value={dsaTime}
                    onChange={(event) => setDsaTime(event.target.value)}
                    placeholder="O(N)"
                    className="font-mono"
                  />
                </Field>
                <Field label="Space complexity" htmlFor="dsa-space">
                  <TextInput
                    id="dsa-space"
                    value={dsaSpace}
                    onChange={(event) => setDsaSpace(event.target.value)}
                    placeholder="O(1)"
                    className="font-mono"
                  />
                </Field>
              </div>
              <Field label="Approach" htmlFor="dsa-approach">
                <TextArea
                  id="dsa-approach"
                  rows={2}
                  value={dsaApproach}
                  onChange={(event) => setDsaApproach(event.target.value)}
                  placeholder="Intuition and approach"
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <Field label="Language" htmlFor="dsa-lang">
                  <SelectInput
                    id="dsa-lang"
                    value={dsaLang}
                    onChange={(event) => setDsaLang(event.target.value)}
                  >
                    {LANGUAGES.map((language) => (
                      <option key={language} value={language}>
                        {language}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Solution" htmlFor="dsa-code">
                  <textarea
                    id="dsa-code"
                    value={dsaCode}
                    onChange={(event) => setDsaCode(event.target.value)}
                    rows={5}
                    placeholder="// Solution"
                    className="cm-code w-full rounded-md border border-line bg-ink p-3 text-slate-100 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
                  />
                </Field>
              </div>
              <Button variant="primary" fullWidth icon={Plus} onClick={handleAddDsa}>
                Attach solution
              </Button>
            </div>
          )}
        </div>
      </Sheet>

      {/* Publication settings sheet */}
      <Sheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Publication settings"
        description="Who can read this, and which topics it belongs to."
        footer={
          <Button variant="primary" fullWidth onClick={() => setSettingsOpen(false)}>
            Done
          </Button>
        }
      >
        <div className="space-y-5">
          <Field
            label="Topics"
            htmlFor="tags-input"
            hint="Comma separated, up to 10. Each topic also works as a tag on the contribution."
          >
            <TextInput
              id="tags-input"
              value={tagsInput}
              onChange={(event) => setTagsInput(event.target.value)}
              placeholder="react, system-design, dsa"
            />
          </Field>

          <div>
            <p className="mb-2 text-[12.5px] font-semibold text-ink-soft">Visibility</p>
            <SegmentedTabs
              variant="segmented"
              ariaLabel="Visibility"
              value={visibility}
              onChange={setVisibility}
              items={VISIBILITY_ITEMS}
            />
            <p className="mt-2 text-[12px] leading-relaxed text-ink-faint">
              {visibility === "public"
                ? "Anyone on ConnectMinds can read this."
                : visibility === "followers"
                  ? "Only members who follow you can read this."
                  : "Only members of the Circle you choose can read this."}
            </p>
          </div>

          {visibility === "circle" && (
            <Field
              label="Target Circle"
              htmlFor="circle-select"
              hint={
                myCircles.length === 0
                  ? "You have not joined a Circle yet."
                  : "Only Circles you belong to are listed."
              }
            >
              <SelectInput
                id="circle-select"
                value={circleId}
                onChange={(event) => setCircleId(event.target.value)}
              >
                <option value="">Select a Circle</option>
                {myCircles.map((circle) => (
                  <option key={circle._id} value={circle._id}>
                    {circle.name} ({circle.category})
                  </option>
                ))}
              </SelectInput>
            </Field>
          )}

          <div className="border-t border-line pt-4">
            <p className="flex items-center gap-1.5 text-[12px] text-ink-muted">
              <FileText size={13} aria-hidden="true" />
              Save draft keeps this private until you publish it.
            </p>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
