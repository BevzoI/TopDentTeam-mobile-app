import * as SecureStore from "expo-secure-store";
import React, { createContext, ReactNode, useEffect, useState } from "react";
import API, { setAuthToken } from "../api/api";
import { registerForPushNotifications } from "../services/notifications";
import { connectSocket, disconnectSocket } from "../services/socket";

interface UserType {
  id: string;
  email: string;
  role: string;
  avatar?: string;
  token: string;
}

interface AuthContextType {
  user: UserType | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<UserType>) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  login: async () => false,
  logout: async () => {},
  updateUser: async () => {},
});

interface Props {
  children: ReactNode;
}

export const AuthProvider = ({ children }: Props) => {
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);

  /* ==========================================
     RESTORE SESSION
  ========================================== */
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const storedUser = await SecureStore.getItemAsync("user");

        if (storedUser) {
          const parsed: UserType = JSON.parse(storedUser);

          setAuthToken(parsed.token);
          setUser(parsed);

          // 🔥 важливо — підключаємо socket
          connectSocket(parsed.token);

          console.log("✅ Session restored");
        }
      } catch (err) {
        console.log("Restore session error:", err);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  /* ==========================================
     LOGIN
  ========================================== */
  const login = async (email: string, password: string) => {
    try {
      const res = await API.post("/auth/login", {
        email,
        password,
      });

      if (res.data.status !== "success") return false;

      const token = res.data.token;
      const backendUser = res.data.user;

      if (!token || !backendUser) return false;

      const fullUser: UserType = {
        id: backendUser._id,
        email: backendUser.email,
        role: backendUser.role,
        avatar: backendUser.avatar,
        token,
      };

      await SecureStore.setItemAsync("user", JSON.stringify(fullUser));

      setAuthToken(token);
      setUser(fullUser);

      // 🔥 підключаємо socket
      connectSocket(token);

      /* 🔔 PUSH TOKEN */
      const pushToken = await registerForPushNotifications();
      if (pushToken) {
        try {
          await API.post("/users/push-token", { token: pushToken });
        } catch (err) {
          console.log("Push token save error:", err);
        }
      }

      return true;
    } catch (error: any) {
      console.log("Login error:", error.response?.data || error.message);
      return false;
    }
  };

  /* ==========================================
     UPDATE USER
  ========================================== */
  const updateUser = async (data: Partial<UserType>) => {
    if (!user) return;

    const updatedUser = { ...user, ...data };

    setUser(updatedUser);
    await SecureStore.setItemAsync("user", JSON.stringify(updatedUser));
  };

  /* ==========================================
     LOGOUT
  ========================================== */
  const logout = async () => {
    disconnectSocket(); // 🔥 обов'язково

    await SecureStore.deleteItemAsync("user");
    setAuthToken(null);
    setUser(null);
  };

  if (loading) return null;

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};