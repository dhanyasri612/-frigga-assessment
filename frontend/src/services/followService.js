import api from './api';

export const followUser = async (userId) => {
  const response = await api.post(`/users/${userId}/follow`);
  return response.data;
};

export const unfollowUser = async (userId) => {
  const response = await api.delete(`/users/${userId}/follow`);
  return response.data;
};

export const getFollowers = async (userId, page = 1, limit = 20) => {
  const response = await api.get(`/users/${userId}/followers`, { params: { page, limit } });
  return response.data;
};

export const getFollowing = async (userId, page = 1, limit = 20) => {
  const response = await api.get(`/users/${userId}/following`, { params: { page, limit } });
  return response.data;
};
