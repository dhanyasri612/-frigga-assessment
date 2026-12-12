import api from "./api";

export const createPost = async (postData) => {
  const response = await api.post("/posts", postData);
  return response.data;
};

export const getFeedPosts = async (page = 1, limit = 10) => {
  const response = await api.get("/posts", {
    params: { page, limit },
  });
  return response.data;
};

export const togglePostLike = async (postId) => {
  const response = await api.patch(`/posts/${postId}/like`);
  // response.data is the full backend envelope: { success, message, data: { postId, isLiked, likesCount } }
  return response.data;
};

export const updatePost = async (postId, postData) => {
  const response = await api.patch(`/posts/${postId}`, postData);
  return response.data;
};

export const deletePost = async (postId) => {
  const response = await api.delete(`/posts/${postId}`);
  return response.data;
};

export const getFeedPostsFiltered = async (page = 1, limit = 10, postType = '', search = '') => {
  const params = { page, limit };
  if (postType) params.postType = postType;
  if (search) params.search = search;
  const response = await api.get('/posts', { params });
  return response.data;
};

export const togglePostSave = async (postId) => {
  const response = await api.patch(`/posts/${postId}/save`);
  return response.data;
};

export const getSavedPosts = async (page = 1, limit = 10) => {
  const response = await api.get('/posts/saved', { params: { page, limit } });
  return response.data;
};
