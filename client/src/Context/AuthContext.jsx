
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import axios from "axios";

const AuthContext = createContext(null);

const API_URL = "http://localhost:5000/auth";

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const tokenRef = useRef(null);

  const updateAccessToken = (token) => {
    tokenRef.current = token;
    setAccessToken(token);
  };

  // Axios request interceptor
  useEffect(() => {
    const interceptorId = api.interceptors.request.use(
      (config) => {
        if (tokenRef.current) {
          config.headers.Authorization =
            `Bearer ${tokenRef.current}`;
        }

        return config;
      },
      (error) => Promise.reject(error)
    );

    return () => {
      api.interceptors.request.eject(interceptorId);
    };
  }, []);

  // Get current logged-in user
  const getMe = async (token = tokenRef.current) => {
    try {
      const response = await api.get("/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const currentUser =
        response.data.user || response.data;

      setUser(currentUser);

      return currentUser;
    } catch (error) {
      setUser(null);
      throw error;
    }
  };

  // Refresh access token
  const refreshAccessToken = async () => {
    try {
      const response = await api.post("/refresh");

      const newToken = response.data.accessToken;

      if (!newToken) {
        throw new Error("Access token not received");
      }

      updateAccessToken(newToken);

      return newToken;
    } catch (error) {
      updateAccessToken(null);
      setUser(null);

      return null;
    }
  };

  // Login
  const loginUser = async (credentials) => {
    const response = await api.post("/login", credentials);

    const { user: loggedInUser, accessToken: token } =
      response.data;

    if (!token) {
      throw new Error("Access token not received");
    }

    updateAccessToken(token);
    setUser(loggedInUser);

    return response.data;
  };

  // Register
  const registerUser = async (userData) => {
    const response = await api.post("/register", userData);

    return response.data;
  };

  // Logout current device
  const logOutUser = async () => {
    try {
      await api.post("/logout");
    } finally {
      updateAccessToken(null);
      setUser(null);
    }
  };

  // Logout all devices
  const logOutAllDevices = async () => {
    try {
      await api.post("/logout-all");
    } finally {
      updateAccessToken(null);
      setUser(null);
    }
  };

  // Initialize authentication
  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        const token = await refreshAccessToken();

        if (token && mounted) {
          await getMe(token);
        }
      } catch (error) {
        console.error("Authentication initialization failed:", error);

        updateAccessToken(null);
        setUser(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, []);

  const value = {
    user,
    accessToken,
    loading,
    loginUser,
    registerUser,
    logOutUser,
    logOutAllDevices,
    getMe,
    refreshAccessToken,
    isAuthenticated: Boolean(user),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};

export default AuthContext;
