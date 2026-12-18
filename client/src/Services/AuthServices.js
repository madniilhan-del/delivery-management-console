
import api from "./api";

// Register user
export const registerUser = async (userData) => {
  const response = await api.post("/auth/register", userData);
  return response.data;
};

// Verify email OTP
export const verifyEmail = async (verificationData) => {
  const response = await api.post(
    "/auth/verify-email",
    verificationData
  );

  return response.data;
};

// Resend OTP
export const resendOTP = async (email) => {
  const response = await api.post("/auth/resend-otp", { email });
  return response.data;
};

// Login user
export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};

// Get logged-in user
export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

// Logout user
export const logoutUser = async () => {
  const response = await api.post("/auth/logout");
  return response.data;
};

export default {
  registerUser,
  verifyEmail,
  resendOTP,
  loginUser,
  getCurrentUser,
  logoutUser,
};
