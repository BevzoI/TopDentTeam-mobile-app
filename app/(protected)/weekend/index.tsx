import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import API from "../../../src/api/api";
import { AuthContext } from "../../../src/context/AuthContext";

type WeekendItem = {
  _id: string;
  userId?: {
    name?: string;
    email?: string;
  };
  dateFrom: string;
  dateTo: string;
  reason: "vacation" | "doctor" | "sick_day" | "other";
  note?: string;
  status: "new" | "approved" | "rejected";
};

export default function WeekendScreen() {
  const { user } = useContext(AuthContext);
  const router = useRouter();

  const [items, setItems] = useState<WeekendItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/weekend");
      setItems(res.data?.data || []);
    } catch (error) {
      console.log("Load weekend error:", error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadRequests();
    }, [loadRequests])
  );

  const updateStatus = async (id: string, status: "approved" | "rejected") => {
    try {
      await API.patch(`/weekend/${id}/status`, { status });
      await loadRequests();
    } catch (error) {
      console.log("Update weekend status error:", error);
      Alert.alert("Chyba", "Nepodařilo se změnit status");
    }
  };

  const deleteRequest = async (id: string) => {
    Alert.alert(
      "Smazat omluvenku?",
      "Tuto akci nelze vrátit zpět.",
      [
        { text: "Zrušit", style: "cancel" },
        {
          text: "Smazat",
          style: "destructive",
          onPress: async () => {
            try {
              const res = await API.delete(`/weekend/${id}`);

              if (res.data?.status === "success") {
                await loadRequests();
              } else {
                Alert.alert("Chyba", "Nepodařilo se smazat záznam");
              }
            } catch (error) {
              console.log("Delete weekend error:", error);
              Alert.alert("Chyba", "Nepodařilo se smazat záznam");
            }
          },
        },
      ]
    );
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("cs-CZ");

  const getReasonLabel = (item: WeekendItem) => {
    switch (item.reason) {
      case "vacation":
        return "Dovolená";
      case "doctor":
        return "Lékař";
      case "sick_day":
        return "Sick day";
      case "other":
        return item.note || "Jiné";
      default:
        return "";
    }
  };

  const renderItem = ({ item }: { item: WeekendItem }) => (
    <View style={styles.card}>
      {user?.role === "admin" ? (
        <Text style={styles.userName}>
          {item.userId?.name || item.userId?.email || "Uživatel"}
        </Text>
      ) : null}

      <Text style={styles.dateText}>
        {formatDate(item.dateFrom)} — {formatDate(item.dateTo)}
      </Text>

      <Text style={styles.reasonText}>{getReasonLabel(item)}</Text>

      <Text
        style={[
          styles.statusText,
          item.status === "approved"
            ? styles.statusApproved
            : item.status === "rejected"
              ? styles.statusRejected
              : styles.statusPending,
        ]}
      >
        {item.status === "approved"
          ? "Schváleno"
          : item.status === "rejected"
            ? "Zamítnuto"
            : "Čeká na schválení"}
      </Text>

      {user?.role === "admin" ? (
        <View style={styles.actionsRow}>
          {item.status === "new" ? (
            <>
              <TouchableOpacity
                style={styles.approveBtn}
                onPress={() => updateStatus(item._id, "approved")}
              >
                <Text style={styles.actionBtnText}>Schválit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.rejectBtn}
                onPress={() => updateStatus(item._id, "rejected")}
              >
                <Text style={styles.actionBtnText}>Zamítnout</Text>
              </TouchableOpacity>
            </>
          ) : null}

          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => deleteRequest(item._id)}
          >
            <Text style={styles.actionBtnText}>Smazat</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.pageTitle}>Omluvenky / Dovolená</Text>

      <FlatList
        data={items}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Žádné záznamy nejsou k dispozici.</Text>
        }
      />

      {user?.role !== "admin" ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push("/(protected)/weekend/add" as any)}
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
    padding: 16,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  userName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1f6fbf",
    marginBottom: 6,
  },
  dateText: {
    fontSize: 15,
    color: "#111827",
    marginBottom: 6,
  },
  reasonText: {
    color: "#4b5563",
    marginBottom: 8,
  },
  statusText: {
    fontWeight: "700",
  },
  statusApproved: {
    color: "#16a34a",
  },
  statusRejected: {
    color: "#ef4444",
  },
  statusPending: {
    color: "#d97706",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    flexWrap: "wrap",
  },
  approveBtn: {
    backgroundColor: "#10b981",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  rejectBtn: {
    backgroundColor: "#ef4444",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  deleteBtn: {
    backgroundColor: "#6b7280",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  actionBtnText: {
    color: "#fff",
    fontWeight: "700",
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