import api from "./api";

// Get comments for a specific post
export const getPostComments = async (postId, page = 1, limit = 10) => {
  const response = await api.get(`/comments/${postId}`, {
    params: { page, limit },
  });

  return response.data;
};

// Add a comment to a post
export const createComment = async (postId, content) => {
  const response = await api.post(`/comments/${postId}`, { content });

  return response.data;
};

// Delete your own comment
export const deleteComment = async (commentId) => {
  const response = await api.delete(`/comments/${commentId}`);

  return response.data;
};

// Update your own comment
export const updateComment = async (commentId, content) => {
  const response = await api.patch(`/comments/${commentId}`, { content });

  return response.data;
};

export const replyToComment = async (postId, commentId, content) => {
  const response = await api.post(`/comments/${postId}/reply/${commentId}`, { content });
  return response.data;
};

export const getCommentReplies = async (commentId, page = 1, limit = 10) => {
  const response = await api.get(`/comments/${commentId}/replies`, { params: { page, limit } });
  return response.data;
};

export const toggleCommentLike = async (commentId) => {
  const response = await api.patch(`/comments/${commentId}/like`);
  return response.data;
};
