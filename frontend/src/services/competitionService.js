import api from "./api";

export const listCompetitions = async (params = {}) => {
  const response = await api.get("/competitions", { params });
  return response.data;
};

export const createCompetition = async (payload) => {
  const response = await api.post("/competitions", payload);
  return response.data;
};

export const updateCompetition = async (id, payload) => {
  const response = await api.patch(`/competitions/${id}`, payload);
  return response.data;
};

export const cancelCompetition = async (id) => {
  const response = await api.post(`/competitions/${id}/cancel`);
  return response.data;
};

export const getCompetitionById = async (id) => {
  const response = await api.get(`/competitions/${id}`);
  return response.data;
};

export const joinCompetition = async (id, inviteCode = "") => {
  const response = await api.post(`/competitions/${id}/join`, { inviteCode });
  return response.data;
};

export const startCompetitionAttempt = async (id) => {
  const response = await api.post(`/competitions/${id}/start`);
  return response.data;
};

export const saveCompetitionAttemptAnswers = async (id, attemptId, payload) => {
  const response = await api.put(
    `/competitions/${id}/attempts/${attemptId}/answers`,
    payload,
  );
  return response.data;
};

export const submitCompetitionAttempt = async (id, payload) => {
  const response = await api.post(`/competitions/${id}/submit`, payload);
  return response.data;
};

export const getCompetitionLeaderboard = async (id) => {
  const response = await api.get(`/competitions/${id}/leaderboard`);
  return response.data;
};

export const getMyCompetitionHistory = async () => {
  const response = await api.get("/competitions/my/history");
  return response.data;
};
