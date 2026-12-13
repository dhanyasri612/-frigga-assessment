import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import ApiError from "../utils/ApiError.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(__dirname, "../../uploads");

export const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB per file
export const MAX_TOTAL_UPLOAD_SIZE = 35 * 1024 * 1024; // 35 MB per request
export const MAX_FILES_PER_REQUEST = 10;

// Explicit allowlist of extensions -> safe server-assigned MIME + resource kind
const ALLOWED_TYPES = {
  // Documents
  ".pdf": { mime: "application/pdf", kind: "document", sig: "pdf" },
  ".doc": { mime: "application/msword", kind: "document", sig: "ole2" },
  ".docx": {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    kind: "document",
    sig: "zip",
  },
  ".ppt": { mime: "application/vnd.ms-powerpoint", kind: "document", sig: "ole2" },
  ".pptx": {
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    kind: "document",
    sig: "zip",
  },
  ".xls": { mime: "application/vnd.ms-excel", kind: "document", sig: "ole2" },
  ".xlsx": {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    kind: "document",
    sig: "zip",
  },
  ".txt": { mime: "text/plain; charset=utf-8", kind: "document", sig: "text" },
  ".md": { mime: "text/markdown; charset=utf-8", kind: "document", sig: "text" },
  ".csv": { mime: "text/csv; charset=utf-8", kind: "document", sig: "text" },

  // Archives
  ".zip": { mime: "application/zip", kind: "archive", sig: "zip" },

  // Images
  ".png": { mime: "image/png", kind: "image", sig: "png" },
  ".jpg": { mime: "image/jpeg", kind: "image", sig: "jpeg" },
  ".jpeg": { mime: "image/jpeg", kind: "image", sig: "jpeg" },
  ".gif": { mime: "image/gif", kind: "image", sig: "gif" },
  ".webp": { mime: "image/webp", kind: "image", sig: "webp" },

  // Videos
  ".mp4": { mime: "video/mp4", kind: "video", sig: "mp4" },
  ".webm": { mime: "video/webm", kind: "video", sig: "webm" },

  // Code / Data
  ".js": { mime: "text/plain; charset=utf-8", kind: "code", sig: "text" },
  ".jsx": { mime: "text/plain; charset=utf-8", kind: "code", sig: "text" },
  ".ts": { mime: "text/plain; charset=utf-8", kind: "code", sig: "text" },
  ".tsx": { mime: "text/plain; charset=utf-8", kind: "code", sig: "text" },
  ".py": { mime: "text/plain; charset=utf-8", kind: "code", sig: "text" },
  ".java": { mime: "text/plain; charset=utf-8", kind: "code", sig: "text" },
  ".cpp": { mime: "text/plain; charset=utf-8", kind: "code", sig: "text" },
  ".c": { mime: "text/plain; charset=utf-8", kind: "code", sig: "text" },
  ".json": { mime: "application/json; charset=utf-8", kind: "code", sig: "text" },
};

function verifyMagicBytes(buffer, sig) {
  if (!buffer || buffer.length === 0) return false;
  switch (sig) {
    case "pdf":
      return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    case "zip":
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07)
      );
    case "ole2":
      return (
        buffer.length >= 8 &&
        buffer[0] === 0xd0 &&
        buffer[1] === 0xcf &&
        buffer[2] === 0x11 &&
        buffer[3] === 0xe0
      );
    case "png":
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case "jpeg":
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );
    case "gif":
      return (
        buffer.subarray(0, 6).toString("ascii") === "GIF87a" ||
        buffer.subarray(0, 6).toString("ascii") === "GIF89a"
      );
    case "webp":
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "mp4":
      return (
        buffer.length >= 12 &&
        buffer.subarray(4, 8).toString("ascii") === "ftyp"
      );
    case "webm":
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    case "text": {
      // Reject binary null bytes in text/code files
      const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
      return !sample.includes(0x00);
    }
    default:
      return false;
  }
}

function sanitizeDisplayName(name) {
  const base = path.basename(String(name || "file")).replace(/[\x00-\x1f<>:"/\\|?*]/g, "_");
  return base.slice(0, 200) || "file";
}

function parseMultipart(bodyBuffer, boundary) {
  const boundaryBuf = Buffer.from(`--${boundary}`);
  const parts = [];
  let start = bodyBuffer.indexOf(boundaryBuf);

  while (start !== -1) {
    start += boundaryBuf.length;
    if (bodyBuffer[start] === 0x2d && bodyBuffer[start + 1] === 0x2d) break; // -- closing boundary
    if (bodyBuffer[start] === 0x0d && bodyBuffer[start + 1] === 0x0a) start += 2;

    const nextBoundary = bodyBuffer.indexOf(boundaryBuf, start);
    if (nextBoundary === -1) break;

    // Strip trailing \r\n before boundary
    let partEnd = nextBoundary;
    if (bodyBuffer[partEnd - 2] === 0x0d && bodyBuffer[partEnd - 1] === 0x0a) {
      partEnd -= 2;
    }

    const headerEnd = bodyBuffer.indexOf(Buffer.from("\r\n\r\n"), start);
    if (headerEnd === -1 || headerEnd > partEnd) {
      start = nextBoundary;
      continue;
    }

    const headerStr = bodyBuffer.subarray(start, headerEnd).toString("utf8");
    const contentBuf = bodyBuffer.subarray(headerEnd + 4, partEnd);

    const dispMatch = headerStr.match(/Content-Disposition:\s*form-data;\s*([^;\r\n]+)(?:;\s*([^\r\n]+))?/i);
    if (dispMatch) {
      const fullDisp = headerStr;
      const nameMatch = fullDisp.match(/\bname="([^"]+)"/i);
      const fileMatch = fullDisp.match(/\bfilename="([^"]*)"/i);
      if (fileMatch) {
        parts.push({
          fieldName: nameMatch?.[1] || "files",
          originalName: fileMatch[1],
          buffer: contentBuf,
        });
      }
    }

    start = nextBoundary;
  }

  return parts;
}

export async function handleMultipartUpload(req, res, next) {
  try {
    const contentType = req.headers["content-type"] || "";
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
    if (!boundaryMatch) {
      return next(new ApiError(400, "Invalid multipart/form-data request."));
    }
    const boundary = boundaryMatch[1] || boundaryMatch[2];

    const chunks = [];
    let totalBytes = 0;

    await new Promise((resolve, reject) => {
      req.on("data", (chunk) => {
        totalBytes += chunk.length;
        if (totalBytes > MAX_TOTAL_UPLOAD_SIZE) {
          reject(new ApiError(413, "Total upload size exceeds 35 MB limit."));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on("end", resolve);
      req.on("error", reject);
    });

    const bodyBuffer = Buffer.concat(chunks);
    const fileParts = parseMultipart(bodyBuffer, boundary);

    if (fileParts.length === 0) {
      return next(new ApiError(400, "No files were provided."));
    }
    if (fileParts.length > MAX_FILES_PER_REQUEST) {
      return next(new ApiError(400, `Maximum ${MAX_FILES_PER_REQUEST} files allowed per upload.`));
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    const savedFiles = [];

    for (const part of fileParts) {
      if (part.buffer.length === 0) {
        return next(new ApiError(400, `File "${part.originalName}" is empty.`));
      }
      if (part.buffer.length > MAX_FILE_SIZE) {
        return next(new ApiError(413, `File "${part.originalName}" exceeds the 15 MB limit.`));
      }

      const displayName = sanitizeDisplayName(part.originalName);
      const ext = path.extname(displayName).toLowerCase();
      const spec = ALLOWED_TYPES[ext];

      if (!spec) {
        return next(
          new ApiError(
            400,
            `File type "${ext || "unknown"}" is not supported. Allowed: PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, TXT, MD, ZIP, PNG/JPG/GIF/WEBP, MP4/WEBM, and code files.`,
          ),
        );
      }

      if (!verifyMagicBytes(part.buffer, spec.sig)) {
        return next(
          new ApiError(
            400,
            `File "${displayName}" failed content signature verification for ${ext}.`,
          ),
        );
      }

      const storedName = `${crypto.randomUUID()}${ext}`;
      const diskPath = path.join(UPLOAD_DIR, storedName);
      await fs.writeFile(diskPath, part.buffer);

      savedFiles.push({
        originalName: displayName,
        storedName,
        ext,
        mimeType: spec.mime,
        kind: spec.kind,
        size: part.buffer.length,
      });
    }

    req.uploadedFiles = savedFiles;
    return next();
  } catch (err) {
    return next(err);
  }
}
