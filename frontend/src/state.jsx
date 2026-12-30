import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Navigate, useLocation } from "react-router-dom";
import { io } from "socket.io-client";
import { api, browserTimezone } from "./api";
import { Modal } from "./components";
const AuthContext = createContext(null),
  ToastContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export const useToast = () => useContext(ToastContext);
export const TimezoneContext = createContext(browserTimezone);
export const useTimezone = () => useContext(TimezoneContext);
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <ToastContext.Provider value={setToast}>
      {children}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </ToastContext.Provider>
  );
}
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [expired, setExpired] = useState(null);
  const client = useQueryClient();
  const location = useLocation();
  function continueToLogin() {
    setExpired(null);
  }
  const clear = useCallback(
    (message) => {
      setUser(null);
      client.clear();
      if (message) setExpired(message);
    },
    [client],
  );
  useEffect(() => {
    let active = true;
    api
      .get("/auth/me")
      .then((r) => {
        if (active) setUser(r.data.data.user);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const handler = (event) => {
      if (user) clear(event.detail.message);
    };
    window.addEventListener("auth:expired", handler);
    return () => window.removeEventListener("auth:expired", handler);
  }, [clear, user]);
  useEffect(() => {
    if (!user) return;
    const socket = io(import.meta.env.VITE_SOCKET_URL || undefined, {
      withCredentials: true,
      reconnection: true,
    });
    socket.on("session:revoked", (event) => clear(event.message));
    socket.on("connect_error", (error) => {
      if (error.data?.code) clear(error.message);
    });
    // HTTP revalidation provides a fallback when realtime delivery is unavailable.
    const timer = setInterval(() => api.get("/auth/me").catch(() => {}), 60000);
    return () => {
      socket.disconnect();
      clearInterval(timer);
    };
  }, [user, clear]);
  async function login(data) {
    client.clear();
    const response = await api.post("/auth/login", data);
    setExpired(null);
    setUser(response.data.data.user);
    return response.data.data.user;
  }
  async function logout() {
    await api.post("/auth/logout");
    clear();
  }
  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {expired && location.pathname !== "/login" ? (
        <Navigate to="/login" replace />
      ) : (
        children
      )}
      {expired && (
        <Modal title="Your session has ended" onClose={continueToLogin}>
          <p>{expired}</p>
          <button className="btn primary mt-5" onClick={continueToLogin}>
            Continue to sign in
          </button>
        </Modal>
      )}
    </AuthContext.Provider>
  );
}
