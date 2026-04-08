import { create } from 'zustand';
import AuthService from '../services/AuthService';
import SessionManager from '../services/SessionManager';
import { setOnUnauthorized } from '../services/ApiClient';
import useSyncStore from './syncStore';
import SecurityService from '../services/SecurityService';

const useAuthStore = create((set, get) => ({
  // ─── State ──────────────────────────────────────────────
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  isLocked: false,

  // ─── Actions ────────────────────────────────────────────

  /**
   * Login — calls API, saves session, updates state
   */
  login: async (mobile, password, role) => {
    const data = await AuthService.login(mobile, password, role);
    await SessionManager.saveSession(data.token, data.user);

    set({
      user: data.user,
      token: data.token,
      isAuthenticated: true,
      isLoading: false,
    });

    // Trigger sync automatically
    useSyncStore.getState().startSync();

    return data;
  },

  /**
   * Logout — calls API, clears session, resets state
   */
  logout: async () => {
    try {
      await AuthService.logout();
    } catch (err) {
      // Silently fail — we still clear the local session
    }
    await SessionManager.clearSession();

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  /**
   * Restore session — called on app launch
   * Checks AsyncStorage for saved token, validates against backend
   */
  restoreSession: async () => {
    set({ isLoading: true });

    try {
      const session = await SessionManager.loadSession();
      const hasPin = await SecurityService.hasAppPin();

      if (session) {
        set({
          user: session.user,
          token: session.token,
          isAuthenticated: true,
          isLocked: hasPin,
          isLoading: false,
        });
      } else {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    } catch (err) {
      console.error('restoreSession error:', err.message);
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  /**
   * Update user data in store + storage (e.g., after profile edit)
   */
  updateUser: async (updatedUser) => {
    set({ user: updatedUser });
    const token = get().token;
    if (token) {
      await SessionManager.saveSession(token, updatedUser);
    }
  },

  /**
   * Unlock the app temporarily for this session
   */
  unlockApp: () => {
    set({ isLocked: false });
  },

  /**
   * Lock the app manually (e.g. going to background)
   */
  lockApp: async () => {
    const hasPin = await SecurityService.hasAppPin();
    if (hasPin) {
      set({ isLocked: true });
    }
  }
}));

// ─── Wire 401 interceptor to trigger logout ────────────────
setOnUnauthorized(() => {
  const { isAuthenticated, logout } = useAuthStore.getState();
  if (isAuthenticated) {
    logout();
  }
});

export default useAuthStore;
