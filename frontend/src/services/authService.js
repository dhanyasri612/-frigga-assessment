import api from "./api";
import useAuthStore from "../store/authStore";

export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};

export const registerUser = async (userData) => {
  const response = await api.post("/auth/register", userData);
  return response.data;
};

export const verifyEmail = async (verificationData) => {
  const response = await api.post("/auth/verify-email", verificationData);
  return response.data;
};

export const resendVerification = async (data) => {
  const response = await api.post("/auth/resend-verification", data);
  return response.data;
};

export const forgotPassword = async (data) => {
  const response = await api.post("/auth/forgot-password", data);
  return response.data;
};

export const resetPassword = async ({ email, otp, newPassword }) => {
  const response = await api.post("/auth/reset-password", {
    email,
    otp,
    newPassword,
  });

  return response.data;
};


export const logoutUser = async () => {
  try {
    const response = await api.post("/auth/logout");
    return response.data;
  } finally {
    useAuthStore.getState().clearAuth();
  }
};


export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

export const refreshSession = async () => {
  const response = await api.post("/auth/refresh");
  return response.data;
};


let initializationPromise = null;

export const restoreSession = () => {
  // Prevent duplicate refresh requests in React StrictMode.
  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    try {
      const refreshResponse = await refreshSession();

      const accessToken = refreshResponse.data.accessToken;

      const profileResponse = await api.get("/auth/me", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const user = profileResponse.data.data.user;

      useAuthStore.getState().setAuth(user, accessToken);
    } catch (error) {
      useAuthStore.getState().clearAuth();
      console.log(error);
    } finally {
      initializationPromise = null;
    }
  })();

  return initializationPromise;
};
