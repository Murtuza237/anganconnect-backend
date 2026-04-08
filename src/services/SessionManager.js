import AsyncStorage from '@react-native-async-storage/async-storage';
import AuthService from './AuthService';
import { setAuthToken, clearAuthToken } from './ApiClient';

// ─── AsyncStorage Keys ───────────────────────────────────
const KEYS = {
  TOKEN: '@auth_token',
  USER: '@auth_user',
  USER_TYPE: '@auth_userType',
  SAVED_MOBILE: '@saved_mobile',
  LAST_SYNC_TIME: '@last_sync_time',
};

/**
 * SessionManager — single source of truth for auth session persistence.
 * All other files import from here — nothing else touches AsyncStorage for auth.
 */
const SessionManager = {
  /**
   * Save session after successful login
   * @param {string} token - JWT token
   * @param {object} user - User object
   */
  saveSession: async (token, user) => {
    try {
      await AsyncStorage.multiSet([
        [KEYS.TOKEN, token],
        [KEYS.USER, JSON.stringify(user)],
      ]);
      // Set the Authorization header on ApiClient immediately
      setAuthToken(token);
    } catch (err) {
      console.error('SessionManager.saveSession failed:', err.message);
      throw err;
    }
  },

  /**
   * Load session from storage and validate against backend.
   * @returns {object|null} user object if valid, null if no session
   */
  loadSession: async () => {
    try {
      const [[, token], [, userStr]] = await AsyncStorage.multiGet([
        KEYS.TOKEN,
        KEYS.USER,
      ]);

      if (!token) {
        return null;
      }

      // Set token on ApiClient first so the validation call works
      setAuthToken(token);

      // Try to validate token against backend
      try {
        const data = await AuthService.getMe();
        // Token is valid — update cached user in case it changed server-side
        await AsyncStorage.setItem(KEYS.USER, JSON.stringify(data.user));
        return { token, user: data.user };
      } catch (apiError) {
        if (apiError.response?.status === 401) {
          // Token is invalid or blacklisted — clear everything
          await SessionManager.clearSession();
          return null;
        }
        // Network error — return cached user, flag for re-validation
        if (userStr) {
          const cachedUser = JSON.parse(userStr);
          cachedUser._needsRevalidation = true;
          return { token, user: cachedUser };
        }
        return null;
      }
    } catch (err) {
      console.error('SessionManager.loadSession failed:', err.message);
      return null;
    }
  },

  /**
   * Clear all auth-related data from storage
   */
  clearSession: async () => {
    try {
      await AsyncStorage.multiRemove([
        KEYS.TOKEN,
        KEYS.USER,
        KEYS.USER_TYPE,
        KEYS.LAST_SYNC_TIME,
      ]);
      clearAuthToken();
    } catch (err) {
      console.error('SessionManager.clearSession failed:', err.message);
    }
  },

  /**
   * Save the user's mobile number for "Remember Me" functionality
   */
  saveMobile: async (mobile) => {
    try {
      await AsyncStorage.setItem(KEYS.SAVED_MOBILE, mobile);
    } catch (err) {
      console.error('SessionManager.saveMobile failed:', err.message);
    }
  },

  /**
   * Remove saved mobile
   */
  removeSavedMobile: async () => {
    try {
      await AsyncStorage.removeItem(KEYS.SAVED_MOBILE);
    } catch (err) {
      console.error('SessionManager.removeSavedMobile failed:', err.message);
    }
  },

  /**
   * Get the saved mobile number (for pre-filling login)
   * @returns {string|null}
   */
  getSavedMobile: async () => {
    try {
      return await AsyncStorage.getItem(KEYS.SAVED_MOBILE);
    } catch (err) {
      return null;
    }
  },

  /**
   * Save the selected user type
   */
  saveUserType: async (userType) => {
    try {
      await AsyncStorage.setItem(KEYS.USER_TYPE, userType);
    } catch (err) {
      console.error('SessionManager.saveUserType failed:', err.message);
    }
  },

  /**
   * Get saved user type
   * @returns {string|null}
   */
  getSavedUserType: async () => {
    try {
      return await AsyncStorage.getItem(KEYS.USER_TYPE);
    } catch (err) {
      return null;
    }
  },

  /**
   * Update last sync timestamp
   */
  setLastSyncTime: async () => {
    try {
      await AsyncStorage.setItem(KEYS.LAST_SYNC_TIME, new Date().toISOString());
    } catch (err) {
      console.error('SessionManager.setLastSyncTime failed:', err.message);
    }
  },

  /**
   * Get last sync timestamp
   * @returns {string|null}
   */
  getLastSyncTime: async () => {
    try {
      return await AsyncStorage.getItem(KEYS.LAST_SYNC_TIME);
    } catch (err) {
      return null;
    }
  },
};

export default SessionManager;
