import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import API from "../../src/api/api";

const { width } = Dimensions.get("window");

export default function News() {
  const [news, setNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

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

  const handleDelete = (id: string) => {
    Alert.alert("Smazat novinku?", "Tuto akci nelze vrátit zpět.", [
      { text: "Zrušit", style: "cancel" },
      {
        text: "Smazat",
        style: "destructive",
        onPress: async () => {
          try {
            await API.delete(`/news/${id}`);
            setNews((prev) => prev.filter((item) => item._id !== id));
          } catch (error) {
            console.log("Delete news error:", error);
            Alert.alert("Chyba", "Nepodařilo se smazat novinku");
          }
        },
      },
    ]);
  };

  const renderImages = (attachments: any[]) => {
    const images = attachments?.filter((a) => a.type === "image") || [];

    if (images.length === 0) return null;

    if (images.length === 1) {
      return (
        <TouchableOpacity onPress={() => setPreviewImage(images[0].url)}>
          <Image source={{ uri: images[0].url }} style={styles.singleImage} />
        </TouchableOpacity>
      );
    }

    return (
      <View style={styles.grid}>
        {images.slice(0, 4).map((img, index) => (
          <TouchableOpacity
            key={index}
            style={styles.gridItem}
            onPress={() => setPreviewImage(img.url)}
          >
            <Image source={{ uri: img.url }} style={styles.gridImage} />
            {index === 3 && images.length > 4 && (
              <View style={styles.overlay}>
                <Text style={styles.overlayText}>+{images.length - 4}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderFiles = (attachments: any[]) => {
    const files = attachments?.filter((a) => a.type !== "image") || [];

    return files.map((file, index) => (
      <TouchableOpacity key={index} onPress={() => Linking.openURL(file.url)}>
        <Text style={styles.file}>📎 {file.name}</Text>
      </TouchableOpacity>
    ));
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
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.text}>{item.text}</Text>

            {renderImages(item.attachments)}
            {renderFiles(item.attachments)}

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

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() =>
                  router.push({
                    pathname: "/(protected)/news/edit/[id]",
                    params: { id: item._id },
                  })
                }
              >
                <Text style={styles.actionText}>Upravit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDelete(item._id)}
              >
                <Text style={styles.actionText}>Smazat</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      <Modal visible={!!previewImage} transparent>
        <TouchableOpacity
          style={styles.modal}
          onPress={() => setPreviewImage(null)}
        >
          <Image source={{ uri: previewImage! }} style={styles.fullImage} />
        </TouchableOpacity>
      </Modal>

      <TouchableOpacity
        style={styles.fab}
        onPress={() =>
          router.push({
            pathname: "/(protected)/news/add",
          })
        }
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
  },
  card: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 14,
    marginBottom: 15,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 5,
  },
  text: {
    marginBottom: 10,
  },
  singleImage: {
    width: "100%",
    height: 220,
    borderRadius: 12,
    marginBottom: 10,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
    marginBottom: 10,
  },
  gridItem: {
    width: (width - 50) / 2,
    height: 120,
  },
  gridImage: {
    width: "100%",
    height: "100%",
    borderRadius: 10,
  },
  overlay: {
    position: "absolute",
    backgroundColor: "#0008",
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 10,
  },
  overlayText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
  },
  file: {
    color: "#1f6fbf",
    marginBottom: 5,
  },
  meta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  metaText: {
    fontSize: 12,
    color: "#777",
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 15,
  },
  editBtn: {
    flex: 1,
    backgroundColor: "#1f6fbf",
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  deleteBtn: {
    flex: 1,
    backgroundColor: "#d32f2f",
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  actionText: {
    color: "#fff",
    fontWeight: "600",
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 30,
    backgroundColor: "#1f6fbf",
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  fabText: {
    color: "#fff",
    fontSize: 28,
  },
  modal: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },
  fullImage: {
    width: "100%",
    height: "80%",
    resizeMode: "contain",
  },
});