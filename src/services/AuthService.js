import ApiClient from './ApiClient';

/**
 * AuthService — all auth-related API calls
 */
const AuthService = {
  /**
   * Login with mobile, password, and role
   * @returns {{ token: string, user: object }}
   */
  login: async (mobile, password, role) => {
    const response = await ApiClient.post('/auth/login', {
      mobile,
      password,
      role,
    });
    return response.data;
  },

  /**
   * Logout — blacklists the current token
   */
  logout: async () => {
    try {
      await ApiClient.post('/auth/logout');
    } catch (err) {
      // Even if logout API fails, we'll clear local session anyway
      console.warn('Logout API call failed:', err.message);
    }
  },

  /**
   * Get current user profile (validates token)
   * @returns {{ user: object }}
   */
  getMe: async () => {
    const response = await ApiClient.get('/auth/me');
    return response.data;
  },

  /**
   * Refresh token — get a new token with fresh expiry
   * @returns {{ token: string, user: object }}
   */
  refreshToken: async () => {
    const response = await ApiClient.post('/auth/refresh');
    return response.data;
  },
};

export default AuthService;
