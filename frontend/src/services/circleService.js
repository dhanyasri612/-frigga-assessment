import api from "./api";

export const listCircles = async (params = {}) => {
  const response = await api.get("/circles", { params });
  return response.data;
};

export const createCircle = async (payload) => {
  const response = await api.post("/circles", payload);
  return response.data;
};

export const getCircleById = async (id) => {
  const response = await api.get(`/circles/${id}`);
  return response.data;
};

export const joinCircle = async (id) => {
  const response = await api.post(`/circles/${id}/join`);
  return response.data;
};

export const leaveCircle = async (id) => {
  const response = await api.post(`/circles/${id}/leave`);
  return response.data;
};

export const getCircleInvitations = async (params = {}) => {
  const response = await api.get("/circles/invitations", { params });
  return response.data;
};

export const inviteCircleMember = async (id, email) => {
  const response = await api.post(`/circles/${id}/invitations`, { email });
  return response.data;
};

export const respondToCircleInvitation = async (id, decision) => {
  const response = await api.post(`/circles/${id}/invitations/${decision}`);
  return response.data;
};

export const addCircleDiscussion = async (id, payload) => {
  const response = await api.post(`/circles/${id}/discussions`, payload);
  return response.data;
};

export const addDiscussionReply = async (id, discussionId, content) => {
  const response = await api.post(`/circles/${id}/discussions/${discussionId}/replies`, { content });
  return response.data;
};

export const addCircleProject = async (id, payload) => {
  const response = await api.post(`/circles/${id}/projects`, payload);
  return response.data;
};
