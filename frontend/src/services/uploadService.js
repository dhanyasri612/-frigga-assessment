import api from "./api";

export const uploadFiles = async (files, visibility = "public") => {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  const response = await api.post(`/uploads?visibility=${encodeURIComponent(visibility)}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const fetchGithubRepoMeta = async (url) => {
  const response = await api.get("/uploads/github-meta", { params: { url } });
  return response.data;
};

export const fetchProtectedFileBlobUrl = async (fileUrl) => {
  const cleanPath = fileUrl.startsWith("/api/") ? fileUrl.slice(4) : fileUrl;
  const response = await api.get(cleanPath, { responseType: "blob" });
  return URL.createObjectURL(response.data);
};
