import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import API from "../../../src/api/api";
import { AuthContext } from "../../../src/context/AuthContext";

type AlbumItem = {
  _id: string;
  title: string;
  description?: string;
  photos?: { _id: string }[];
  createdBy?: {
    _id?: string;
    name?: string;
    email?: string;
  };
};

export default function GalleryScreen() {
  const router = useRouter();
  const { user } = useContext(AuthContext);

  const [albums, setAlbums] = useState<AlbumItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const loadAlbums = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/gallery");
      setAlbums(res.data?.data || []);
    } catch (error) {
      console.log("Load gallery error:", error);
      setAlbums([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadAlbums();
    }, [loadAlbums]),
  );

  const createAlbum = async () => {
    if (!title.trim()) {
      Alert.alert("Chyba", "Vyplňte název alba");
      return;
    }

    try {
      const res = await API.post("/gallery", {
        title: title.trim(),
        description: description.trim(),
      });

      if (res.data?.status === "success" && res.data?.data?._id) {
        const albumId = res.data.data._id;

        setShowCreate(false);
        setTitle("");
        setDescription("");

        await loadAlbums();

        router.push({
          pathname: "/(protected)/gallery/[id]",
          params: { id: albumId },
        } as any);
      } else {
        Alert.alert("Chyba", "Nepodařilo se vytvořit album");
      }
    } catch (error: any) {
      console.log(
        "Create album error:",
        error?.response?.data || error?.message || error,
      );
      Alert.alert(
        "Chyba",
        error?.response?.data?.message || "Nepodařilo se vytvořit album",
      );
    }
  };

  const deleteAlbum = async (id: string) => {
    Alert.alert("Smazat album?", "Tato akce smaže i všechny fotografie.", [
      { text: "Zrušit", style: "cancel" },
      {
        text: "Smazat",
        style: "destructive",
        onPress: async () => {
          try {
            const res = await API.delete(`/gallery/${id}`);
            if (res.data?.status === "success") {
              await loadAlbums();
            } else {
              Alert.alert("Chyba", "Nepodařilo se smazat album");
            }
          } catch (error) {
            console.log("Delete album error:", error);
            Alert.alert("Chyba", "Nepodařilo se smazat album");
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: AlbumItem }) => {
    const canDelete =
      user?.role === "admin" || item.createdBy?._id === user?.id;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          router.push({
            pathname: "/(protected)/gallery/[id]",
            params: { id: item._id },
          } as any)
        }
      >
        <Text style={styles.cardTitle}>{item.title}</Text>

        {item.description ? (
          <Text style={styles.cardDescription}>{item.description}</Text>
        ) : null}

        <Text style={styles.meta}>{item.photos?.length || 0} foto</Text>

        {canDelete ? (
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => deleteAlbum(item._id)}
          >
            <Text style={styles.deleteBtnText}>Smazat album</Text>
          </TouchableOpacity>
        ) : null}
      </TouchableOpacity>
    );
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
      <Text style={styles.pageTitle}>Fotogalerie</Text>

      {showCreate ? (
        <View style={styles.formCard}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Název alba"
            style={styles.input}
          />

          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Popis alba"
            style={[styles.input, styles.textarea]}
            multiline
          />

          <TouchableOpacity style={styles.saveBtn} onPress={createAlbum}>
            <Text style={styles.saveBtnText}>Vytvořit album</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => {
              setShowCreate(false);
              setTitle("");
              setDescription("");
            }}
          >
            <Text style={styles.cancelBtnText}>Zrušit</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <FlatList
        data={albums}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Žádná alba nejsou k dispozici.</Text>
        }
      />

      {!showCreate ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setShowCreate(true)}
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
    paddingBottom: 110,
  },
  emptyText: {
    textAlign: "center",
    color: "#6b7280",
    marginTop: 30,
  },
  formCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  textarea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  saveBtn: {
    backgroundColor: "#1f6fbf",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 10,
  },
  saveBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
  cancelBtn: {
    backgroundColor: "#e5e7eb",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelBtnText: {
    color: "#111827",
    fontWeight: "700",
    fontSize: 16,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1f6fbf",
  },
  cardDescription: {
    color: "#4b5563",
    marginTop: 6,
  },
  meta: {
    color: "#6b7280",
    marginTop: 10,
    fontWeight: "600",
  },
  deleteBtn: {
    marginTop: 12,
    backgroundColor: "#ef4444",
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  deleteBtnText: {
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
  },
  fabText: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "500",
    marginTop: -2,
  },
});
