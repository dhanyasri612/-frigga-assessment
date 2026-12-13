import mongoose from "mongoose";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const authorize = (...allowedRoles) =>
  asyncHandler(async (req, res, next) => {
    if (!mongoose.Types.ObjectId.isValid(req.user?.id)) {
      throw new ApiError(403, "Account is not available.");
    }
    const user = await User.findById(req.user?.id)
      .select("role isEmailVerified accountStatus")
      .lean();

    if (
      !user ||
      !user.isEmailVerified ||
      user.accountStatus !== "active"
    ) {
      throw new ApiError(403, "Account is not available.");
    }

    if (!allowedRoles.includes(user.role)) {
      throw new ApiError(403, "You do not have permission to access this resource.");
    }

    req.user.role = user.role;
    next();
  });