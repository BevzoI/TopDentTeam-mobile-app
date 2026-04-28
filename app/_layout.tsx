import { Stack } from "expo-router";
import { AuthProvider } from "../src/context/AuthContext";
import { NotificationsProvider } from "../src/context/NotificationsContext";

export default function RootLayout() {
  return (
    <AuthProvider>
      <NotificationsProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </NotificationsProvider>
    </AuthProvider>
  );
}