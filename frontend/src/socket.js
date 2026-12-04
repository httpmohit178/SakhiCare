import { io } from "socket.io-client";
import { getAuthToken } from "./api";

const SOCKET_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL || undefined, {
      transports: ["websocket", "polling"],
      autoConnect: true,
      auth: { token: getAuthToken() }
    });
  }
  return socketInstance;
}

export function syncSocketAuth() {
  const token = getAuthToken();
  const s = getSocket();
  s.auth = { token };
  if (s.connected) {
    s.emit("auth:sync", token);
  } else {
    s.connect();
  }
  return s;
}
