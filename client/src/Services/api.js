
import axios from "axios";

let accessToken = null;

// Store access token in JavaScript memory.
export const setAccessToken = (token) => {
  accessToken = token;
};

// Get current access token (used by Socket.IO).
export const getAccessToken = () => {
  return accessToken;
};

// Clear access token during logout.
export const clearAccessToken = () => {
  accessToken = null;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

// Automatically attach JWT to protected requests.
api.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
