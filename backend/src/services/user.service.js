import User from "../models/User.js";


export const getUserProfile = async (userId) => {
  const user = await User.findById(userId).select(
    "name email role isEmailVerified accountStatus profile createdAt",
  );

  if (!user || !user.isEmailVerified || user.accountStatus !== "active") {
    const error = new Error("User account is unavailable.");
    error.statusCode = 404;
    throw error;
  }

  return user;
};


export const updateUserProfile = async (userId, profileData) => {
  const user = await User.findOneAndUpdate(
    {
      _id: userId,
      isEmailVerified: true,
      accountStatus: "active",
    },
    {
      $set: Object.fromEntries(
        Object.entries(profileData).map(([key, value]) => [
          `profile.${key}`,
          value,
        ]),
      ),
    },
    {
      new: true,
      runValidators: true,
    },
  ).select("name email role isEmailVerified profile createdAt");

  if (!user) {
    const error = new Error("User account is unavailable.");
    error.statusCode = 404;
    throw error;
  }

  return user;
};
