import User from "../models/User.js";
import VerificationToken from "../models/VerificationToken.js";
import { verifyOTP } from "../utils/otp.js";
import { hashPassword } from "../utils/password.js";
import { generateOTP, hashOTP } from "../utils/otp.js";
import { sendVerificationEmail } from "./email.service.js";


import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import RefreshSession from "../models/RefreshSession.js";
import { comparePassword } from "../utils/password.js";
import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} from "../utils/token.js";
import {env} from "../config/env.js";
import { sendPasswordResetEmail } from "./email.service.js";


export const registerUser = async ({ name, email, password }) => {
  // Check whether the email is already registered
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    const error = new Error("An account with this email already exists");
    error.statusCode = 409;
    throw error;
  }

  // Hash password before storing it
  const hashedPassword = await hashPassword(password);

  // Create new user
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  try {
    // Generate verification OTP
    const otp = generateOTP();
    const tokenHash = hashOTP(otp);

    // Remove previous unused verification tokens
    await VerificationToken.deleteMany({
      user: user._id,
      purpose: "email_verification",
    });

    // Store only the hashed OTP
    await VerificationToken.create({
      user: user._id,
      tokenHash,
      purpose: "email_verification",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    // Send OTP to user's email
    await sendVerificationEmail(email, otp);

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
      },
    };
  } catch (error) {
    // Avoid leaving an account that cannot complete registration
    await VerificationToken.deleteMany({
      user: user._id,
      purpose: "email_verification",
    });

    await User.deleteOne({ _id: user._id });

    throw error;
  }
};

export const verifyUserEmail = async ({ email, otp }) => {
  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    const error = new Error("Invalid email or OTP");
    error.statusCode = 400;
    throw error;
  }

  if (user.isEmailVerified) {
    const error = new Error("Email is already verified");
    error.statusCode = 409;
    throw error;
  }

  const now = new Date();

  const verificationToken = await VerificationToken.findOne({
    user: user._id,
    purpose: "email_verification",
    consumedAt: null,
    expiresAt: { $gt: now },
    attempts: { $lt: 5 },
  }).select("+tokenHash");

  if (!verificationToken) {
    const error = new Error(
      "OTP is invalid, expired, or has reached the maximum attempts. Request a new OTP.",
    );
    error.statusCode = 400;
    throw error;
  }

  const isValid = verifyOTP(otp, verificationToken.tokenHash);

  if (!isValid) {
    await VerificationToken.updateOne(
      {
        _id: verificationToken._id,
        consumedAt: null,
        attempts: { $lt: 5 },
      },
      { $inc: { attempts: 1 } },
    );

    const error = new Error("Incorrect OTP");
    error.statusCode = 400;
    throw error;
  }

  // Atomically consume the OTP to prevent reuse.
  const consumedToken = await VerificationToken.findOneAndUpdate(
    {
      _id: verificationToken._id,
      consumedAt: null,
      expiresAt: { $gt: new Date() },
      attempts: { $lt: 5 },
    },
    { $set: { consumedAt: new Date() } },
    { new: true },
  );

  if (!consumedToken) {
    const error = new Error("OTP is no longer valid. Request a new OTP.");
    error.statusCode = 400;
    throw error;
  }

  user.isEmailVerified = true;
  await user.save();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    isEmailVerified: user.isEmailVerified,
  };
};

export const resendVerificationOTP = async ({ email }) => {
  const user = await User.findOne({
    email: email.toLowerCase(),
  });

  if (!user) {
    const error = new Error("Account not found");
    error.statusCode = 404;
    throw error;
  }

  if (user.isEmailVerified) {
    const error = new Error("Email is already verified");
    error.statusCode = 409;
    throw error;
  }

  const now = new Date();
  const cooldown = 60 * 1000;

  if (
    user.emailVerificationLastSentAt &&
    now - user.emailVerificationLastSentAt < cooldown
  ) {
    const remainingSeconds = Math.ceil(
      (cooldown - (now - user.emailVerificationLastSentAt)) / 1000,
    );

    const error = new Error(
      `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
    );
    error.statusCode = 429;
    throw error;
  }

  const otp = generateOTP();
  const tokenHash = hashOTP(otp);

  // Reserve the cooldown before sending the email.
  const previousSentAt = user.emailVerificationLastSentAt;
  user.emailVerificationLastSentAt = now;
  await user.save();

  let newToken;

  try {
    newToken = await VerificationToken.create({
      user: user._id,
      tokenHash,
      purpose: "email_verification",
      expiresAt: new Date(now.getTime() + 10 * 60 * 1000),
      attempts: 0,
    });

    await sendVerificationEmail(user.email, otp);

    // Invalidate previous unused verification OTPs only after delivery.
    await VerificationToken.updateMany(
      {
        user: user._id,
        purpose: "email_verification",
        _id: { $ne: newToken._id },
        consumedAt: null,
      },
      { $set: { consumedAt: now } },
    );

    return {
      email: user.email,
      expiresIn: "10 minutes",
      resendCooldown: "60 seconds",
    };
  } catch (error) {
    if (newToken) {
      await VerificationToken.deleteOne({ _id: newToken._id });
    }

    // Restore the previous cooldown timestamp if email delivery failed.
    user.emailVerificationLastSentAt = previousSentAt;
    await user.save();

    throw error;
  }
};


export const loginUser = async ({ email, password }, requestInfo = {}) => {
  const user = await User.findOne({
    email: email.toLowerCase(),
  }).select("+password");

  // Use a generic message so we don't reveal whether an email exists.
  const invalidCredentials = () => {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    return error;
  };

  if (!user) throw invalidCredentials();

  const passwordMatches = await comparePassword(password, user.password);

  if (!passwordMatches) throw invalidCredentials();

  if (!user.isEmailVerified) {
    const error = new Error("Please verify your email before logging in");
    error.statusCode = 403;
    throw error;
  }

  if (user.accountStatus !== "active") {
    const error = new Error("This account is not active");
    error.statusCode = 403;
    throw error;
  }

  const refreshToken = generateRefreshToken();

  await RefreshSession.create({
    user: user._id,
    tokenHash: hashRefreshToken(refreshToken),
    familyId: crypto.randomUUID(),
    expiresAt: new Date(
      Date.now() + Number(env.REFRESH_TOKEN_DAYS) * 24 * 60 * 60 * 1000,
    ),
    userAgent: requestInfo.userAgent,
    ipAddress: requestInfo.ipAddress,
  });

  user.lastLoginAt = new Date();
  await user.save();

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    },
    accessToken: generateAccessToken(user),
    refreshToken,
  };
};



export const refreshUserSession = async (oldToken, requestInfo = {}) => {
  if (!oldToken) {
    const error = new Error("Refresh token is required");
    error.statusCode = 401;
    throw error;
  }

  const tokenHash = hashRefreshToken(oldToken);

  const session = await RefreshSession.findOne({ tokenHash }).select(
    "+tokenHash",
  );

  if (!session) {
    const error = new Error("Invalid refresh token");
    error.statusCode = 401;
    throw error;
  }

  // A revoked token being presented again may indicate token theft.
  if (session.revokedAt) {
    await RefreshSession.updateMany(
      { familyId: session.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );

    const error = new Error(
      "Refresh token reuse detected. Please log in again.",
    );
    error.statusCode = 401;
    throw error;
  }

  if (session.expiresAt <= new Date()) {
    const error = new Error("Refresh token has expired");
    error.statusCode = 401;
    throw error;
  }

  // Atomically revoke the old session so it cannot be refreshed twice.
  const revokedSession = await RefreshSession.findOneAndUpdate(
    {
      _id: session._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    { $set: { revokedAt: new Date() } },
    { new: true },
  );

  if (!revokedSession) {
    const error = new Error("Refresh token is no longer valid");
    error.statusCode = 401;
    throw error;
  }

  const user = await User.findById(session.user);

  if (!user || !user.isEmailVerified || user.accountStatus !== "active") {
    await RefreshSession.updateMany(
      { familyId: session.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );

    const error = new Error("Account is not available");
    error.statusCode = 403;
    throw error;
  }

  const newRefreshToken = generateRefreshToken();

  const newSession = await RefreshSession.create({
    user: user._id,
    tokenHash: hashRefreshToken(newRefreshToken),
    familyId: session.familyId,
    expiresAt: new Date(
      Date.now() + Number(env.REFRESH_TOKEN_DAYS) * 24 * 60 * 60 * 1000,
    ),
    userAgent: requestInfo.userAgent,
    ipAddress: requestInfo.ipAddress,
  });

  await RefreshSession.updateOne(
    { _id: session._id },
    { $set: { replacedBy: newSession._id } },
  );

  return {
    accessToken: generateAccessToken(user),
    refreshToken: newRefreshToken,
  };
};



export const logoutUser = async (refreshToken) => {
  if (refreshToken) {
    await RefreshSession.updateOne(
      {
        tokenHash: hashRefreshToken(refreshToken),
        revokedAt: null,
      },
      { $set: { revokedAt: new Date() } },
    );
  }
};



export const requestPasswordReset = async ({ email }) => {
  const normalizedEmail = email.toLowerCase();

  const genericResponse = {
    message:
      "If an eligible account exists, a password reset OTP will be sent.",
  };

  const user = await User.findOne({
    email: normalizedEmail,
    isEmailVerified: true,
    accountStatus: "active",
  });

  // Do not reveal whether an account exists.
  if (!user) return genericResponse;

  const now = new Date();
  const cooldown = 60 * 1000;

  if (
    user.passwordResetLastSentAt &&
    now - user.passwordResetLastSentAt < cooldown
  ) {
    return genericResponse;
  }

  const otp = generateOTP();
  const tokenHash = hashOTP(otp);

  const previousSentAt = user.passwordResetLastSentAt;
  user.passwordResetLastSentAt = now;
  await user.save();

  let newToken;

  try {
    newToken = await VerificationToken.create({
      user: user._id,
      tokenHash,
      purpose: "password_reset",
      expiresAt: new Date(now.getTime() + 10 * 60 * 1000),
      attempts: 0,
    });

    await sendPasswordResetEmail(user.email, otp);

    await VerificationToken.updateMany(
      {
        user: user._id,
        purpose: "password_reset",
        _id: { $ne: newToken._id },
        consumedAt: null,
      },
      { $set: { consumedAt: now } },
    );

    return genericResponse;
  } catch (error) {
    if (newToken) {
      await VerificationToken.deleteOne({ _id: newToken._id });
    }

    user.passwordResetLastSentAt = previousSentAt;
    await user.save();

    throw error;
  }
};


export const resetUserPassword = async ({ email, otp, newPassword }) => {
  const user = await User.findOne({
    email: email.toLowerCase(),
    isEmailVerified: true,
    accountStatus: "active",
  });

  const invalidOTP = () => {
    const error = new Error("Invalid or expired password reset OTP");
    error.statusCode = 400;
    return error;
  };

  if (!user) throw invalidOTP();

  const token = await VerificationToken.findOne({
    user: user._id,
    purpose: "password_reset",
    consumedAt: null,
    expiresAt: { $gt: new Date() },
    attempts: { $lt: 5 },
  }).select("+tokenHash");

  if (!token) throw invalidOTP();

  const isValid = verifyOTP(otp, token.tokenHash);

  if (!isValid) {
    await VerificationToken.updateOne(
      {
        _id: token._id,
        consumedAt: null,
        attempts: { $lt: 5 },
      },
      { $inc: { attempts: 1 } },
    );

    throw invalidOTP();
  }

  const consumedToken = await VerificationToken.findOneAndUpdate(
    {
      _id: token._id,
      consumedAt: null,
      expiresAt: { $gt: new Date() },
      attempts: { $lt: 5 },
    },
    { $set: { consumedAt: new Date() } },
    { new: true },
  );

  if (!consumedToken) throw invalidOTP();

  user.password = await hashPassword(newPassword);
  await user.save();

  // Revoke all refresh sessions belonging to this user.
  await RefreshSession.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  return {
    id: user._id,
    email: user.email,
    message: "Password reset successfully. Please log in again.",
  };
};
