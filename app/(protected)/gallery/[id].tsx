import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useContext, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import API from "../../../src/api/api";
import { AuthContext } from "../../../src/context/AuthContext";

type PhotoItem = {
  _id: string;
  url: string;
  filename?: string;
  uploadedBy?: {
    _id?: string;
    name?: string;
    email?: string;
  };
};

type AlbumItem = {
  _id: string;
  title: string;
  description?: string;
  createdBy?: {
    _id?: string;
    name?: string;
    email?: string;
  };
  photos?: PhotoItem[];
};

export default function GalleryAlbumScreen() {
  const { id } = useLocalSearchParams();
  const { user } = useContext(AuthContext);

  const [album, setAlbum] = useState<AlbumItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const loadAlbum = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get(`/gallery/${id}`);
      setAlbum(res.data?.data || null);
    } catch (error) {
      console.log("Load album error:", error);
      setAlbum(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void loadAlbum();
    }, [loadAlbum]),
  );

  const pickAndUploadPhotos = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Chyba", "Povolte přístup k fotkám");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: 20,
    });

    if (result.canceled) return;

    try {
      setUploading(true);

      const formData = new FormData();

      for (const asset of result.assets) {
        const filename =
          asset.fileName ||
          asset.uri.split("/").pop() ||
          `photo-${Date.now()}.jpg`;

        formData.append("photos", {
          uri: asset.uri,
          name: filename,
          type: asset.mimeType || "image/jpeg",
        } as any);
      }

      const res = await API.post(`/gallery/${id}/photos`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data?.status === "success") {
        setAlbum(res.data.data);
      } else {
        Alert.alert("Chyba", "Nepodařilo se nahrát fotografie");
      }
    } catch (error) {
      console.log("Upload photos error:", error);
      Alert.alert("Chyba", "Nepodařilo se nahrát fotografie");
    } finally {
      setUploading(false);
    }
  };

  const deletePhoto = async (photoId: string) => {
    Alert.alert("Smazat fotografii?", "", [
      { text: "Zrušit", style: "cancel" },
      {
        text: "Smazat",
        style: "destructive",
        onPress: async () => {
          try {
            const res = await API.delete(`/gallery/${id}/photos/${photoId}`);

            if (res.data?.status === "success") {
              await loadAlbum();
            } else {
              Alert.alert("Chyba", "Nepodařilo se smazat fotografii");
            }
          } catch (error) {
            console.log("Delete photo error:", error);
            Alert.alert("Chyba", "Nepodařilo se smazat fotografii");
          }
        },
      },
    ]);
  };

  const downloadPhoto = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);

      if (!supported) {
        Alert.alert("Chyba", "Soubor nelze otevřít");
        return;
      }

      await Linking.openURL(url);
    } catch (error) {
      console.log("Download photo error:", error);
      Alert.alert("Chyba", "Nepodařilo se otevřít fotografii");
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!album) {
    return (
      <View style={styles.loader}>
        <Text>Album nebylo nalezeno.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerCard}>
        <Text style={styles.title}>{album.title}</Text>

        {album.description ? (
          <Text style={styles.description}>{album.description}</Text>
        ) : null}

        <TouchableOpacity
          style={styles.uploadBtn}
          onPress={pickAndUploadPhotos}
          disabled={uploading}
        >
          <Text style={styles.uploadBtnText}>
            {uploading ? "Nahrávání..." : "Přidat fotografie"}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={album.photos || []}
        keyExtractor={(item) => item._id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        renderItem={({ item }) => {
          const canDelete =
            user?.role === "admin" ||
            item.uploadedBy?._id === user?.id ||
            album.createdBy?._id === user?.id;

          return (
            <View style={styles.photoCard}>
              <TouchableOpacity onPress={() => Linking.openURL(item.url)}>
                <Image source={{ uri: item.url }} style={styles.photo} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.downloadBtn}
                onPress={() => downloadPhoto(item.url)}
              >
                <Text style={styles.downloadBtnText}>Stáhnout</Text>
              </TouchableOpacity>

              {canDelete ? (
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => deletePhoto(item._id)}
                >
                  <Text style={styles.deleteBtnText}>Smazat</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            V tomto albu zatím nejsou žádné fotografie.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "#f4f6f9",
    alignItems: "center",
  },
  container: {
    flex: 1,
    backgroundColor: "#f4f6f9",
  },
  headerCard: {
    backgroundColor: "#fff",
    margin: 16,
    borderRadius: 16,
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  description: {
    marginTop: 8,
    color: "#4b5563",
  },
  uploadBtn: {
    marginTop: 14,
    backgroundColor: "#1f6fbf",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  uploadBtnText: {
    color: "#fff",
    fontWeight: "700",
  },
  grid: {
    paddingHorizontal: 10,
    paddingBottom: 30,
  },
  photoCard: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 8,
    margin: "1%",
  },
  photo: {
    width: "100%",
    height: 160,
    borderRadius: 10,
    backgroundColor: "#e5e7eb",
  },
  downloadBtn: {
    marginTop: 8,
    backgroundColor: "#1f6fbf",
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
  },
  downloadBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
  },
  deleteBtn: {
    marginTop: 8,
    backgroundColor: "#ef4444",
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
  },
  deleteBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
  },
  emptyText: {
    textAlign: "center",
    color: "#6b7280",
    marginTop: 30,
    width: "100%",
  },
});
