import { create } from "zustand";

// The backend returns `id` on user objects but the feed/components expect `_id`.
// Normalize once here so every consumer can use user._id consistently.
const normalizeUser = (user) => {
  if (!user) return user;
  if (user._id) return user;
  return { ...user, _id: user.id };
};

const useAuthStore = create((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitializing: true,

  setAuth: (user, accessToken) =>
    set({
      user: normalizeUser(user),
      accessToken,
      isAuthenticated: true,
      isInitializing: false,
    }),

  setAccessToken: (accessToken) =>
    set({
      accessToken,
      isAuthenticated: true,
      isInitializing: false,
    }),

  setUser: (user) => set({ user: normalizeUser(user) }),

  setInitialized: () => set({ isInitializing: false }),

  clearAuth: () =>
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isInitializing: false,
    }),
}));

export default useAuthStore;
