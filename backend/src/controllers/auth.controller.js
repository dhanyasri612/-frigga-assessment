import { registerUser } from "../services/auth.service.js";
import asyncHandler from "../utils/asyncHandler.js";
import { verifyUserEmail } from "../services/auth.service.js";
import { resendVerificationOTP } from "../services/auth.service.js";

import {
  loginUser,
  refreshUserSession,
  logoutUser,
} from "../services/auth.service.js";

import {
  refreshCookieOptions,
  clearRefreshCookieOptions,
} from "../utils/cookies.js";

import {
  requestPasswordReset,
  resetUserPassword,
} from "../services/auth.service.js";

export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);

  res.status(201).json({
    success: true,
    message: "Account created. Please verify your email.",
    data: result,
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await verifyUserEmail(req.body);

  res.status(200).json({
    success: true,
    message: "Email verified successfully.",
    data: { user },
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  const result = await resendVerificationOTP(req.body);

  res.status(200).json({
    success: true,
    message: "A new verification OTP has been sent to your email.",
    data: result,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body, {
    userAgent: req.get("user-agent"),
    ipAddress: req.ip,
  });

  res.cookie("connectminds_refresh", result.refreshToken, refreshCookieOptions);

  res.status(200).json({
    success: true,
    message: "Login successful.",
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const result = await refreshUserSession(req.cookies?.connectminds_refresh, {
    userAgent: req.get("user-agent"),
    ipAddress: req.ip,
  });

  res.cookie("connectminds_refresh", result.refreshToken, refreshCookieOptions);

  res.status(200).json({
    success: true,
    message: "Access token refreshed successfully.",
    data: {
      accessToken: result.accessToken,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.cookies?.connectminds_refresh);

  res.clearCookie("connectminds_refresh", clearRefreshCookieOptions);

  res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestPasswordReset(req.body);

  res.status(200).json({
    success: true,
    message: result.message,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await resetUserPassword(req.body);

  res.status(200).json({
    success: true,
    message: result.message,
    data: {
      user: {
        id: result.id,
        email: result.email,
      },
    },
  });
});