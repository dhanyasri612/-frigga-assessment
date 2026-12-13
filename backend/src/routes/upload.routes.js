import { Router } from "express";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { authenticate } from "../middleware/authenticate.js";
import { handleMultipartUpload, UPLOAD_DIR } from "../middleware/upload.js";
import Upload from "../models/Upload.js";
import Post from "../models/Post.js";
import { canAccessPost } from "../utils/postAccess.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

const router = Router();

router.use(authenticate);

// Upload files (multipart/form-data)
router.post(
  "/",
  handleMultipartUpload,
  asyncHandler(async (req, res) => {
    const docs = await Upload.insertMany(
      req.uploadedFiles.map((f) => ({
        owner: req.user.id,
        originalName: f.originalName,
        storedName: f.storedName,
        ext: f.ext,
        mimeType: f.mimeType,
        kind: f.kind,
        size: f.size,
        visibility: "private",
      })),
    );

    const files = docs.map((doc) => ({
      _id: doc._id,
      fileName: doc.originalName,
      fileExt: doc.ext,
      fileSize: doc.size,
      mimeType: doc.mimeType,
      kind: doc.kind,
      url: `/api/uploads/${doc._id}`,
    }));

    res.status(201).json({
      success: true,
      message: `${files.length} file(s) uploaded successfully.`,
      data: { files },
    });
  }),
);

// Fetch real GitHub repository metadata (never fabricates)
router.get(
  "/github-meta",
  asyncHandler(async (req, res) => {
    const rawUrl = String(req.query.url || "").trim();
    const match = rawUrl.match(
      /^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git|\/.*)?$/i,
    );

    if (!match) {
      throw new ApiError(400, "Please provide a valid GitHub repository URL.");
    }

    const owner = match[1];
    const repo = match[2];
    const htmlUrl = `https://github.com/${owner}/${repo}`;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "ConnectMinds-App",
        },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!response.ok) {
        return res.status(200).json({
          success: true,
          data: {
            available: false,
            owner,
            repo,
            fullName: `${owner}/${repo}`,
            htmlUrl,
          },
        });
      }

      const data = await response.json();
      return res.status(200).json({
        success: true,
        data: {
          available: true,
          owner,
          repo,
          fullName: data.full_name || `${owner}/${repo}`,
          description: data.description || "",
          stars: typeof data.stargazers_count === "number" ? data.stargazers_count : null,
          forks: typeof data.forks_count === "number" ? data.forks_count : null,
          language: data.language || "",
          topics: Array.isArray(data.topics) ? data.topics.slice(0, 8) : [],
          htmlUrl: data.html_url || htmlUrl,
        },
      });
    } catch {
      return res.status(200).json({
        success: true,
        data: {
          available: false,
          owner,
          repo,
          fullName: `${owner}/${repo}`,
          htmlUrl,
        },
      });
    }
  }),
);

// Serve uploaded file with visibility / ownership check
router.get(
  "/:fileId",
  asyncHandler(async (req, res) => {
    const { fileId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(fileId)) {
      throw new ApiError(400, "Invalid file ID.");
    }

    const asset = await Upload.findById(fileId).lean();
    if (!asset) {
      throw new ApiError(404, "File not found.");
    }

    const isOwner = String(asset.owner) === String(req.user.id);

    if (!isOwner) {
      if (asset.postId && mongoose.Types.ObjectId.isValid(asset.postId)) {
        const post = await Post.findById(asset.postId).lean();
        const isAttachedToPost = post?.attachments?.some(
          (attachment) =>
            attachment.fileId &&
            String(attachment.fileId) === String(asset._id),
        );
        if (!post || post.status === "deleted" || !isAttachedToPost) {
          throw new ApiError(404, "File is no longer available.");
        }
        const linkedToAnotherPost = await Post.exists({
          _id: { $ne: post._id },
          "attachments.fileId": asset._id,
        });
        if (linkedToAnotherPost) {
          throw new ApiError(
            403,
            "This file is linked to multiple posts and cannot be shared safely.",
          );
        }
        if (!(await canAccessPost(post, req.user.id))) {
          throw new ApiError(403, "You do not have access to this file.");
        }
      } else {
        throw new ApiError(404, "File is not attached to an accessible post.");
      }
    }

    const diskPath = path.join(UPLOAD_DIR, path.basename(asset.storedName));
    if (!fs.existsSync(diskPath)) {
      throw new ApiError(404, "File content missing on storage.");
    }

    const inlineSafe = ["image", "video"].includes(asset.kind) || asset.ext === ".pdf" || asset.ext === ".txt";
    const disposition = inlineSafe ? "inline" : "attachment";

    res.setHeader("Content-Type", asset.mimeType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename="${encodeURIComponent(asset.originalName)}"`,
    );

    fs.createReadStream(diskPath).pipe(res);
  }),
);

export default router;
