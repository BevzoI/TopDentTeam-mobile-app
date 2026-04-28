import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

// 🔥 якщо тестуєш локально — залиш localhost IP
const SOCKET_URL = "http://192.168.0.121:5000";

// 🔥 якщо повертаєшся на продакшн — заміни на:
// const SOCKET_URL = "https://api.topdentteam.cz";

export const connectSocket = (token: string) => {
  socket = io(SOCKET_URL, {
    auth: {
      token,
    },
    transports: ["websocket"],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on("connect", () => {
    console.log("✅ Socket connected");
  });

  socket.on("disconnect", () => {
    console.log("❌ Socket disconnected");
  });

  socket.on("connect_error", (err) => {
    console.log("Socket auth error:", err.message);
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};