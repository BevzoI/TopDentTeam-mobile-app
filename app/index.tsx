import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

export default function Home() {
  const router = useRouter();

  const items = [
    { title: "Nástěnka", route: "/(protected)/news" },
    { title: "Zprávy", route: "/(protected)/chat" },
    { title: "Kurzy", route: "/(protected)/courses" },
    { title: "Akce", route: "/(protected)/events" },
    { title: "Dotazníky", route: "/(protected)/poll" },
    { title: "Kontakty", route: "/(protected)/users" },
  ];

  return (
    <View style={styles.container}>
      {items.map((item, index) => (
        <TouchableOpacity
          key={index}
          style={styles.card}
          onPress={() => router.push(item.route)}
        >
          <Text style={styles.text}>{item.title}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f6f9",
    padding: 15,
  },
  card: {
    backgroundColor: "#9db9d4",
    padding: 30,
    borderRadius: 20,
    marginBottom: 15,
    alignItems: "center",
  },
  text: {
    fontSize: 18,
    fontWeight: "600",
  },
});