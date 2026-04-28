import { useContext, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import API from "../../src/api/api";
import { AuthContext } from "../../src/context/AuthContext";

interface GroupItem {
  _id?: string;
  id?: string;
  name?: string;
}

interface UserItem {
  _id: string;
  id?: string;
  name?: string;
  email: string;
  phone?: string;
  role: "admin" | "user";
  avatar?: string;
  isActive?: boolean;
  groups?: GroupItem[];
}

export default function UsersScreen() {
  const router = useRouter();
  const { user } = useContext(AuthContext);

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await API.get("/users");
      console.log("USERS RESPONSE:", res.data);

      if (res.data?.status === "success") {
        setUsers(res.data.users || []);
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.log("Load users error:", error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const getGroupNames = (groups?: GroupItem[]) => {
    if (!Array.isArray(groups) || groups.length === 0) {
      return "Bez skupiny";
    }

    return groups
      .map((g) => g.name)
      .filter(Boolean)
      .join(", ");
  };

  const renderUser = ({ item }: { item: UserItem }) => {
    const cardContent = (
      <View style={styles.card}>
        <Image
          source={{
            uri: item.avatar || "https://via.placeholder.com/100",
          }}
          style={styles.avatar}
        />

        <View style={styles.userInfo}>
          <Text style={styles.name}>{item.name || item.email}</Text>
          <Text style={styles.email}>{item.email}</Text>

          {item.phone ? <Text style={styles.meta}>📞 {item.phone}</Text> : null}

          <Text style={styles.meta}>👥 {getGroupNames(item.groups)}</Text>

          <View style={styles.badgesRow}>
            <View
              style={[
                styles.badge,
                item.role === "admin" ? styles.badgeAdmin : styles.badgeUser,
              ]}
            >
              <Text style={styles.badgeText}>
                {item.role === "admin" ? "Admin" : "User"}
              </Text>
            </View>

            <View
              style={[
                styles.badge,
                item.isActive ? styles.badgeActive : styles.badgePending,
              ]}
            >
              <Text style={styles.badgeText}>
                {item.isActive ? "Aktivní" : "Čeká na aktivaci"}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );

    if (user?.role === "admin") {
      return (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push(`/(protected)/users/edit/${item._id}` as any)}
        >
          {cardContent}
        </TouchableOpacity>
      );
    }

    return cardContent;
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.pageTitle}>Uživatelé</Text>

      <FlatList
        data={users}
        keyExtractor={(item) => item._id}
        renderItem={renderUser}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Žádní uživatelé nebyli nalezeni.</Text>
        }
      />

      {user?.role === "admin" ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push("/(protected)/users/add" as any)}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "#f4f6f9",
  },
  container: {
    flex: 1,
    backgroundColor: "#f4f6f9",
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  emptyText: {
    textAlign: "center",
    color: "#6b7280",
    marginTop: 30,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    flexDirection: "row",
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#e5e7eb",
  },
  userInfo: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },
  email: {
    color: "#4b5563",
    marginBottom: 6,
  },
  meta: {
    color: "#6b7280",
    fontSize: 13,
    marginBottom: 4,
  },
  badgesRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    marginTop: 6,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeAdmin: {
    backgroundColor: "#7c3aed",
  },
  badgeUser: {
    backgroundColor: "#2563eb",
  },
  badgeActive: {
    backgroundColor: "#16a34a",
  },
  badgePending: {
    backgroundColor: "#f59e0b",
  },
  badgeText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
  },
  fab: {
    position: "absolute",
    right: 22,
    bottom: 28,
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#1f6fbf",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  fabText: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "500",
    marginTop: -2,
  },
});