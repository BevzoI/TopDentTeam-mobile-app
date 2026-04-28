import { useRouter } from "expo-router";
import { useContext } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { NotificationsContext } from "../../src/context/NotificationsContext";

export default function NotificationsScreen() {
  const router = useRouter();
  const { notifications, clearNotification } = useContext(NotificationsContext);

  const items = [
    { key: "news", label: "Nástěnka", route: "/news" },
    { key: "chat", label: "Zprávy", route: "/chat" },
    { key: "courses", label: "Kurzy", route: "/courses" },
    { key: "events", label: "Akce", route: "/events" },
    { key: "poll", label: "Dotazníky", route: "/poll" },
    { key: "weekend", label: "Weekend", route: "/weekend" },
  ] as const;

  const activeItems = items.filter((item) => notifications[item.key]);

  const handleOpen = async (key: typeof items[number]["key"], route: string) => {
    await clearNotification(key);
    router.push(route as any);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Oznámení</Text>

      {activeItems.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Nemáte žádná nová oznámení.</Text>
        </View>
      ) : (
        activeItems.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={styles.card}
            onPress={() => handleOpen(item.key, item.route)}
          >
            <View style={styles.dot} />
            <View style={styles.cardTextWrap}>
              <Text style={styles.cardTitle}>{item.label}</Text>
              <Text style={styles.cardSubtitle}>Máte nový obsah k zobrazení</Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f6f9",
  },
  content: {
    padding: 16,
    paddingBottom: 30,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 16,
  },
  emptyCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 20,
  },
  emptyText: {
    color: "#6b7280",
    fontSize: 15,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#ef4444",
    marginRight: 12,
  },
  cardTextWrap: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  cardSubtitle: {
    marginTop: 3,
    color: "#6b7280",
    fontSize: 13,
  },
  arrow: {
    fontSize: 24,
    color: "#9ca3af",
    marginLeft: 10,
  },
});