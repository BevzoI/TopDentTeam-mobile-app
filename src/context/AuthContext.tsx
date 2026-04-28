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
  phone?: string;
  name?: string;
  token: string;
}

interface AuthContextType {
  user: UserType | null | undefined;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<UserType>) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: undefined,
  login: async () => false,
  logout: async () => {},
  updateUser: async () => {},
});

interface Props {
  children: ReactNode;
}

export const AuthProvider = ({ children }: Props) => {
  const [user, setUser] = useState<UserType | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const storedUser = await SecureStore.getItemAsync("user");
        console.log("📦 STORED USER:", storedUser);

        if (storedUser) {
          const parsed: UserType = JSON.parse(storedUser);

          if (!parsed.token) {
            await SecureStore.deleteItemAsync("user");
            setUser(null);
          } else {
            setAuthToken(parsed.token);
            setUser(parsed);
            connectSocket(parsed.token);
          }
        } else {
          setUser(null);
        }
      } catch (err) {
        console.log("Restore session error:", err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      console.log("📡 LOGIN START:", email);

      const res = await API.post("/auth/login", {
        email,
        password,
      });

      console.log("📥 RESPONSE:", res.data);

      if (res.data.status !== "success") return false;

      const token = res.data.token;
      const backendUser = res.data.user;

      if (!token || !backendUser) return false;

      const fullUser: UserType = {
        id: backendUser._id || backendUser.id,
        email: backendUser.email,
        role: backendUser.role,
        avatar: backendUser.avatar,
        phone: backendUser.phone,
        name: backendUser.name,
        token,
      };

      await SecureStore.setItemAsync("user", JSON.stringify(fullUser));

      setAuthToken(token);
      setUser(fullUser);

      connectSocket(token);

      try {
        const pushToken = await registerForPushNotifications();

        if (pushToken) {
          await API.post("/users/push-token", { token: pushToken });
        }
      } catch (err: any) {
        console.log("⚠️ Push error (ignored):", err.message);
      }

      return true;
    } catch (error: any) {
      console.log("❌ LOGIN ERROR:", error.response?.data || error.message);
      return false;
    }
  };

  const updateUser = async (data: Partial<UserType>) => {
    if (!user) return;

    const updatedUser = { ...user, ...data };

    setUser(updatedUser);
    await SecureStore.setItemAsync("user", JSON.stringify(updatedUser));
  };

  const logout = async () => {
    try {
      disconnectSocket();
      await SecureStore.deleteItemAsync("user");
      setAuthToken(null);
      setUser(null);
      console.log("👋 Logged out");
    } catch (err) {
      console.log("Logout error:", err);
    }
  };

  if (loading) return null;

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};
