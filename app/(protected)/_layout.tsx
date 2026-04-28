import { Redirect, Stack, useRouter } from "expo-router";
import { useContext } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { AuthContext } from "../../src/context/AuthContext";
import { NotificationsContext } from "../../src/context/NotificationsContext";

function CustomHeader() {
  const router = useRouter();
  const { user, logout } = useContext(AuthContext);
  const { unreadCount } = useContext(NotificationsContext);

  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => router.push("/(protected)" as any)}>
        <Text style={styles.logo}>🦷</Text>
      </TouchableOpacity>

      <Text style={styles.title}>TopDentTeam</Text>

      <View style={styles.right}>
        <TouchableOpacity
          onPress={() => router.push("/(protected)/notifications" as any)}
          style={styles.bellWrap}
        >
          <Text style={styles.bell}>🔔</Text>

          {unreadCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 9 ? "9+" : unreadCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>

        {user ? (
          <TouchableOpacity
            onPress={() => router.push("/(protected)/profile" as any)}
          >
            <Image
              source={{
                uri: user.avatar?.startsWith("http")
                  ? user.avatar
                  : `https://topdentteam.cz/assets/${user.avatar || "AV1.webp"}`,
              }}
              style={styles.avatar}
            />
          </TouchableOpacity>
        ) : null}

        {user ? (
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>⎋</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

export default function ProtectedLayout() {
  const { user } = useContext(AuthContext);

  if (user === undefined) {
    return null;
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  return (
    <Stack
      screenOptions={{
        header: () => <CustomHeader />,
      }}
    />
  );
}

const styles = StyleSheet.create({
  header: {
    height: 95,
    backgroundColor: "#1f6fbf",
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  logo: {
    fontSize: 28,
    color: "#fff",
  },
  title: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  bellWrap: {
    position: "relative",
    padding: 6,
    backgroundColor: "#ffffff33",
    borderRadius: 10,
  },
  bell: {
    fontSize: 18,
    color: "#fff",
  },
  badge: {
    position: "absolute",
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: "#fff",
  },
  logoutBtn: {
    padding: 6,
    backgroundColor: "#ffffff33",
    borderRadius: 10,
  },
  logoutText: {
    color: "#fff",
    fontSize: 16,
  },
});
