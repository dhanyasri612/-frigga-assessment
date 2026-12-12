import api from "./api";

// Retrieve the logged-in user's profile
export const getMyProfile = async () => {
  const response = await api.get("/users/me");
  return response.data;
};

// Update the logged-in user's profile
export const updateMyProfile = async (profileData) => {
  const response = await api.patch("/users/me", profileData);
  return response.data;
};
