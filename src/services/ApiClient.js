import axios from 'axios';
import { Platform } from 'react-native';

// ─── Base URL Configuration ─────────────────────────────
// Android emulator uses 10.0.2.2 to reach host localhost
// iOS simulator and web use localhost directly
// For physical devices, replace with your machine's LAN IP
const getBaseUrl = () => {
  if (__DEV__) {
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:5001/api/v1';
    }
    return 'http://localhost:5001/api/v1';
  }
  // 10.21.11.113 is your machine's LAN IP for the demo APK
  return 'http://10.21.11.113:5001/api/v1';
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
// We store a logout callback so the interceptor can trigger logout on 401
let onUnauthorizedCallback = null;

export const setOnUnauthorized = (callback) => {
  onUnauthorizedCallback = callback;
};

ApiClient.interceptors.response.use(
  (response) => response,
  (error) => {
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
