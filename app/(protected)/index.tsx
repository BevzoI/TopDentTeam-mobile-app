import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function Home() {
  const router = useRouter();

  const items = [
    { title: "Nástěnka", icon: "📰", route: "/news" },
    { title: "Zprávy", icon: "💬", route: "/chat" },
    { title: "Kurzy", icon: "🎓", route: "/courses" },
    { title: "Akce", icon: "📅", route: "/events" },
    { title: "Dotazníky", icon: "📋", route: "/poll" },
    { title: "Kontakty", icon: "👥", route: "/users" },
    { title: "Omluvenky", icon: "📝", route: "/weekend" },
    { title: "Fotogalerie", icon: "🖼️", route: "/gallery" },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Hlavní menu</Text>

      <View style={styles.grid}>
        {items.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.card}
            onPress={() => router.push(item.route as any)}
          >
            <Text style={styles.icon}>{item.icon}</Text>
            <Text style={styles.text}>{item.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f6f9",
    padding: 16,
  },
  heading: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 16,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 24,
    paddingVertical: 34,
    paddingHorizontal: 16,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  icon: {
    fontSize: 40,
    marginBottom: 14,
  },
  text: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
  },
});
