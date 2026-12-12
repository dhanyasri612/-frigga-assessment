import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { register } from "../controllers/auth.controller.js";
import { validate } from "../middleware/validate.js";
import { registerSchema } from "../validators/auth.validator.js";

import { verifyEmail } from "../controllers/auth.controller.js";
import { verifyEmailSchema } from "../validators/auth.validator.js";

import { resendVerification } from "../controllers/auth.controller.js";
import {
  resendVerificationSchema,
  loginSchema,
} from "../validators/auth.validator.js";

import {
  login,
  refresh,
  logout,
  getMe,
} from "../controllers/auth.controller.js";

import { authenticate } from "../middleware/authenticate.js";

import {
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";

import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/auth.validator.js";

const router = Router();

const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts. Please try again later.",
  },
});

const resendVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many OTP requests. Please try again later.",
  },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

router.post(
  "/register",
  registrationLimiter,
  validate(registerSchema),
  register,
);

router.post("/verify-email", validate(verifyEmailSchema), verifyEmail);

router.post(
  "/resend-verification",
  resendVerificationLimiter,
  validate(resendVerificationSchema),
  resendVerification,
);

router.post("/login", loginLimiter, validate(loginSchema), login);

router.post("/refresh", refresh);
router.get("/me", authenticate, getMe);

router.post("/logout", logout);

router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  forgotPassword,
);

router.post(
  "/reset-password",
  resetPasswordLimiter,
  validate(resetPasswordSchema),
  resetPassword,
);

export default router;
