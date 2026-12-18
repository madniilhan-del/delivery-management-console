
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import api, {
  setAccessToken as setApiAccessToken,
} from "../Services/api.js";

import socket from "../Services/socket.js";

const AuthContext = createContext(null);

// Prevent duplicate refresh requests.
let refreshPromise = null;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const tokenRef = useRef(null);

  // ==========================================
  // UPDATE ACCESS TOKEN
  // ==========================================

  const updateAccessToken = (token) => {
    tokenRef.current = token;

    setAccessToken(token);
    setApiAccessToken(token);
  };

  // ==========================================
  // SOCKET CONNECTION
  // ==========================================

  useEffect(() => {
    if (!accessToken) {
      socket.disconnect();
      return;
    }

    // Update socket authentication before connecting.
    if (socket.connected) {
      socket.disconnect();
    }

    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, [accessToken]);

  // ==========================================
  // GET CURRENT USER
  // ==========================================

  const getMe = async (token = tokenRef.current) => {
    try {
      if (token) {
        updateAccessToken(token);
      }

      const response = await api.get("/auth/me");

      const currentUser =
        response.data.user || response.data;

      setUser(currentUser);

      return currentUser;
    } catch (error) {
      if (error.response?.status === 401) {
        updateAccessToken(null);
        setUser(null);
      }

      throw error;
    }
  };

  // ==========================================
  // REFRESH ACCESS TOKEN
  // ==========================================

  const refreshAccessToken = async () => {
    if (refreshPromise) {
      return refreshPromise;
    }

    refreshPromise = (async () => {
      try {
        const response = await api.post("/auth/refresh");

        const newToken = response.data.accessToken;

        if (!newToken) {
          throw new Error("Access token not received");
        }

        updateAccessToken(newToken);

        return newToken;
      } catch (error) {
        updateAccessToken(null);
        setUser(null);

        if (error.response?.status !== 401) {
          console.error(
            "Refresh token error:",
            error.response?.data || error.message
          );
        }

        return null;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  };

  // ==========================================
  // LOGIN
  // ==========================================

  const loginUser = async (credentials) => {
    const response = await api.post(
      "/auth/login",
      credentials
    );

    const {
      user: loggedInUser,
      accessToken: token,
    } = response.data;

    if (!token) {
      throw new Error("Access token not received");
    }

    updateAccessToken(token);
    setUser(loggedInUser);

    return response.data;
  };

  // ==========================================
  // REGISTER
  // ==========================================

  const registerUser = async (userData) => {
    const response = await api.post(
      "/auth/register",
      userData
    );

    return response.data;
  };

  // ==========================================
  // LOGOUT CURRENT DEVICE
  // ==========================================

  const logOutUser = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      updateAccessToken(null);
      setUser(null);
    }
  };

  // ==========================================
  // LOGOUT ALL DEVICES
  // ==========================================

  const logOutAllDevices = async () => {
    try {
      await api.post("/auth/logout-all");
    } finally {
      updateAccessToken(null);
      setUser(null);
    }
  };

  // ==========================================
  // INITIALIZE AUTHENTICATION
  // ==========================================

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        const token = await refreshAccessToken();

        if (token && mounted) {
          await getMe(token);
        }
      } catch (error) {
        console.error(
          "Authentication initialization failed:",
          error
        );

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

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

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

// ==========================================
// CUSTOM HOOK
// ==========================================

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
