import axios from 'axios';
import { Platform } from 'react-native';

// ─── Base URL Configuration ─────────────────────────────
// In production, uses EXPO_PUBLIC_API_URL from .env
// In dev, uses platform-appropriate local URL
const getBaseUrl = () => {
  // Always prefer env variable if set
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (__DEV__) {
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:5001/api/v1';
    }
    return 'http://localhost:5001/api/v1';
  }
  return 'https://anganconnect-backend-production.up.railway.app/api/v1';
};

// ─── Axios Instance ──────────────────────────────────────
const ApiClient = axios.create({
  baseURL: getBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Token Management ────────────────────────────────────
let authToken = null;

export const setAuthToken = (token) => {
  authToken = token;
  if (token) {
    ApiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete ApiClient.defaults.headers.common['Authorization'];
  }
};

export const clearAuthToken = () => {
  authToken = null;
  delete ApiClient.defaults.headers.common['Authorization'];
};

// ─── Health Check ────────────────────────────────────────
// Returns true if Railway server is reachable
export const checkServerHealth = async () => {
  try {
    const response = await axios.get(
      `${getBaseUrl()}/health`,
      { timeout: 10000 }
    );
    return response.status === 200;
  } catch (error) {
    // Retry once for Railway cold start latency
    try {
      const retryResponse = await axios.get(
        `${getBaseUrl()}/health`,
        { timeout: 10000 }
      );
      return retryResponse.status === 200;
    } catch (retryError) {
      return false;
    }
  }
};

// ─── Request Interceptor ─────────────────────────────────
ApiClient.interceptors.request.use(
  (config) => {
    // Ensure token is always attached if available
    if (authToken && !config.headers['Authorization']) {
      config.headers['Authorization'] = `Bearer ${authToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ─── Response Interceptor ────────────────────────────────
// Handle 401s and Railway cold start retries
let onUnauthorizedCallback = null;

export const setOnUnauthorized = (callback) => {
  onUnauthorizedCallback = callback;
};

ApiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Retry once on timeout (Railway cold start)
    if (
      error.code === 'ECONNABORTED' &&
      !originalRequest._retried
    ) {
      originalRequest._retried = true;
      originalRequest.timeout = 10000;
      return ApiClient(originalRequest);
    }

    if (error.response?.status === 401) {
      // Token is invalid/expired — trigger logout if callback is set
      // Don't trigger on login endpoint (that has its own error handling)
      const isLoginRequest = error.config?.url?.includes('/auth/login');
      if (!isLoginRequest && onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  }
);

export default ApiClient;
