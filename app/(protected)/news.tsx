import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import API from "../../src/api/api";

interface Attachment {
  url: string;
  name: string;
  type: string;
}

interface NewsItem {
  _id: string;
  title: string;
  text: string;
  publish: string;
  visibility: string;
  attachments?: Attachment[];
  createdAt: string;
  author?: {
    name?: string;
    email?: string;
  };
}

export default function News() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    loadNews();
  }, []);

  const loadNews = async () => {
    try {
      const res = await API.get("/news");
      setNews(res.data.data || []);
    } catch (error) {
      console.log("News error:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#f4f6f9" }}>
      <FlatList
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        data={news}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            {/* TITLE */}
            <Text style={styles.title}>{item.title}</Text>

            {/* TEXT */}
            <Text style={styles.text}>{item.text}</Text>

            {/* ATTACHMENTS */}
            {item.attachments?.map((file, index) =>
              file.type === "image" ? (
                <Image
                  key={index}
                  source={{ uri: file.url }}
                  style={styles.image}
                />
              ) : (
                <TouchableOpacity
                  key={index}
                  onPress={() => Linking.openURL(file.url)}
                >
                  <Text style={styles.file}>📎 {file.name}</Text>
                </TouchableOpacity>
              ),
            )}

            {/* META */}
            <View style={styles.meta}>
              <Text style={styles.metaText}>
                {new Date(item.createdAt).toLocaleDateString("cs-CZ")}
              </Text>

              {item.author && (
                <Text style={styles.metaText}>
                  {item.author.name || item.author.email}
                </Text>
              )}
            </View>

            {/* BADGES */}
            <View style={styles.badgeRow}>
              <Text style={styles.visibilityBadge}>{item.visibility}</Text>

              <Text
                style={[
                  styles.publishBadge,
                  item.publish === "show" ? styles.green : styles.red,
                ]}
              >
                {item.publish === "show" ? "Zobrazeno" : "Skryto"}
              </Text>
            </View>
          </View>
        )}
      />

      {/* FAB BUTTON */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/(protected)/news/add")}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "#f4f6f9",
  },
  card: {
    backgroundColor: "#ffffff",
    padding: 20,
    borderRadius: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  image: {
    width: "100%",
    height: 200,
    borderRadius: 10,
    marginBottom: 10,
  },
  file: {
    color: "#1f6fbf",
    marginBottom: 8,
  },
  meta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  metaText: {
    fontSize: 12,
    color: "#777",
  },
  badgeRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  visibilityBadge: {
    backgroundColor: "#2e7d32",
    color: "#fff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    fontSize: 12,
  },
  publishBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    fontSize: 12,
    color: "#fff",
  },
  green: {
    backgroundColor: "#4caf50",
  },
  red: {
    backgroundColor: "#e53935",
  },
  fab: {
    position: "absolute",
    right: 25,
    bottom: 30,
    backgroundColor: "#1f6fbf",
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
  },
  fabText: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "600",
  },
});
