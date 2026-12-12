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

export const getPublicProfile = async (userId) => {
  const response = await api.get(`/users/${userId}`);
  return response.data;
};

export const searchUsers = async (q = '', page = 1, limit = 10) => {
  const response = await api.get('/users/search', { params: { q, page, limit } });
  return response.data;
};

export const getSuggestedUsers = async (page = 1, limit = 10) => {
  const response = await api.get('/users/suggestions', { params: { page, limit } });
  return response.data;
};
