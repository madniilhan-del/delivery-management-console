
import { io } from "socket.io-client";
import { getAccessToken } from "./api.js";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

const socket = io(SOCKET_URL, {
  withCredentials: true,

  // AuthContext will connect the socket after getting the JWT.
  autoConnect: false,

  // Send the latest access token during every connection handshake.
  auth: (callback) => {
    callback({
      token: getAccessToken(),
    });
  },
});

socket.on("connect", () => {
  console.log("Socket connected:", socket.id);
});

socket.on("disconnect", (reason) => {
  console.log("Socket disconnected:", reason);
});

socket.on("connect_error", (error) => {
  console.error("Socket connection error:", error.message);
});

export default socket;
