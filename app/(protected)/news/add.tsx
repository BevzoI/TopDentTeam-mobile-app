import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import API from "../../../src/api/api";

type Mode = "all" | "users" | "groups";

interface UserItem {
  _id: string;
  id?: string;
  email?: string;
  name?: string;
}

interface GroupItem {
  _id: string;
  id?: string;
  name?: string;
}

interface PickedImage {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
}

export default function AddNews() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [mode, setMode] = useState<Mode>("all");

  const [users, setUsers] = useState<UserItem[]>([]);
  const [groups, setGroups] = useState<GroupItem[]>([]);

  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);

  const [images, setImages] = useState<PickedImage[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void loadUsers();
    void loadGroups();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await API.get("/users");
      const data = res.data?.users || res.data?.data || [];
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log("Users error:", err);
      setUsers([]);
    }
  };

  const loadGroups = async () => {
    try {
      const res = await API.get("/groups");
      const data = res.data?.groups || res.data?.data || [];
      setGroups(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log("Groups error:", err);
      setGroups([]);
    }
  };

  const toggleUser = (id: string) => {
    setSelectedUsers((prev) =>
      prev.includes(id) ? prev.filter((u) => u !== id) : [...prev, id],
    );
  };

  const toggleGroup = (id: string) => {
    setSelectedGroups((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id],
    );
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsMultipleSelection: false,
    });

    if (!result.canceled && result.assets?.length > 0) {
      const asset = result.assets[0];

      // 🔥 Конвертуємо HEIC/HEIF/будь-що в JPEG
      const manipulated = await ImageManipulator.manipulateAsync(
        asset.uri,
        [],
        {
          compress: 0.8,
          format: ImageManipulator.SaveFormat.JPEG,
        },
      );

      setImages((prev) => [
        ...prev,
        {
          uri: manipulated.uri,
          mimeType: "image/jpeg",
          fileName: `photo_${Date.now()}.jpg`,
        },
      ]);
    }
  };

  const removeImage = (uri: string) => {
    setImages((prev) => prev.filter((img) => img.uri !== uri));
  };

  const handleSubmit = async () => {
    if (!title.trim() || !text.trim()) {
      Alert.alert("Chyba", "Vyplňte název a text.");
      return;
    }

    if (mode === "users" && selectedUsers.length === 0) {
      Alert.alert("Chyba", "Vyberte alespoň jednoho uživatele.");
      return;
    }

    if (mode === "groups" && selectedGroups.length === 0) {
      Alert.alert("Chyba", "Vyberte alespoň jednu skupinu.");
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();

      formData.append("title", title.trim());
      formData.append("text", text.trim());
      formData.append("publish", "show");
      formData.append("visibility", mode);

      if (mode === "users") {
        formData.append("specificUsers", JSON.stringify(selectedUsers));
      }

      if (mode === "groups") {
        formData.append("specificGroups", JSON.stringify(selectedGroups));
      }

      images.forEach((img, index) => {
        formData.append("files", {
          uri: img.uri,
          name: img.fileName || `photo_${Date.now()}_${index}.jpg`,
          type: "image/jpeg",
        } as any);
      });

      console.log("FORM DATA DEBUG:", {
        title,
        text,
        mode,
        selectedUsers,
        selectedGroups,
        images,
      });

      const res = await API.post("/news", formData);

      console.log("CREATE NEWS RESPONSE:", res.data);

      Alert.alert("OK", "Novinka vytvořena ✅");
      router.replace("/news");
    } catch (err: any) {
      console.log("UPLOAD ERROR:", err.response?.data || err.message || err);
      Alert.alert(
        "Chyba",
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Upload selhal",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Vytvořit novinku</Text>

      <TextInput
        placeholder="Název"
        style={styles.input}
        value={title}
        onChangeText={setTitle}
      />

      <TextInput
        placeholder="Text"
        style={[styles.input, styles.textarea]}
        multiline
        value={text}
        onChangeText={setText}
      />

      <View style={styles.modeRow}>
        {(["all", "users", "groups"] as Mode[]).map((m) => (
          <TouchableOpacity
            key={m}
            style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
            onPress={() => setMode(m)}
          >
            <Text style={mode === m ? styles.modeTextActive : styles.modeText}>
              {m === "all"
                ? "Všichni"
                : m === "users"
                  ? "Uživatelé"
                  : "Skupiny"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {mode === "users" && (
        <>
          <Text style={styles.sectionTitle}>Vyber uživatele</Text>
          <FlatList
            data={users}
            keyExtractor={(item) =>
              item._id || item.id || Math.random().toString()
            }
            style={styles.list}
            renderItem={({ item }) => {
              const id = item._id || item.id!;
              const selected = selectedUsers.includes(id);

              return (
                <TouchableOpacity
                  style={[styles.item, selected && styles.selected]}
                  onPress={() => toggleUser(id)}
                >
                  <Text>{item.name || item.email || "Uživatel"}</Text>
                  <Text>{selected ? "✅" : ""}</Text>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={<Text>Žádní uživatelé</Text>}
          />
        </>
      )}

      {mode === "groups" && (
        <>
          <Text style={styles.sectionTitle}>Vyber skupiny</Text>
          <FlatList
            data={groups}
            keyExtractor={(item) =>
              item._id || item.id || Math.random().toString()
            }
            style={styles.list}
            renderItem={({ item }) => {
              const id = item._id || item.id!;
              const selected = selectedGroups.includes(id);

              return (
                <TouchableOpacity
                  style={[styles.item, selected && styles.selected]}
                  onPress={() => toggleGroup(id)}
                >
                  <Text>{item.name || "Skupina"}</Text>
                  <Text>{selected ? "✅" : ""}</Text>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={<Text>Žádné skupiny</Text>}
          />
        </>
      )}

      <TouchableOpacity style={styles.imageBtn} onPress={pickImage}>
        <Text style={styles.imageBtnText}>📷 Přidat fotku</Text>
      </TouchableOpacity>

      <FlatList
        horizontal
        data={images}
        keyExtractor={(item) => item.uri}
        renderItem={({ item }) => (
          <View style={styles.previewWrap}>
            <Image source={{ uri: item.uri }} style={styles.preview} />
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => removeImage(item.uri)}
            >
              <Text style={styles.removeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        )}
        style={{ marginBottom: 12 }}
      />

      <TouchableOpacity
        style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
        onPress={handleSubmit}
        disabled={submitting}
      >
        <Text style={styles.submitText}>
          {submitting ? "Ukládám..." : "Uložit"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f4f6f9",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 20,
  },
  input: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  textarea: {
    height: 120,
    textAlignVertical: "top",
  },
  modeRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  modeBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#e0e0e0",
    borderRadius: 10,
  },
  modeBtnActive: {
    backgroundColor: "#1f6fbf",
  },
  modeText: {
    color: "#000",
  },
  modeTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  sectionTitle: {
    fontWeight: "600",
    marginBottom: 8,
  },
  list: {
    maxHeight: 180,
    marginBottom: 12,
  },
  item: {
    padding: 10,
    backgroundColor: "#fff",
    marginBottom: 6,
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  selected: {
    backgroundColor: "#bbdefb",
  },
  imageBtn: {
    backgroundColor: "#1f6fbf",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 12,
  },
  imageBtnText: {
    color: "#fff",
    fontWeight: "600",
  },
  previewWrap: {
    marginRight: 10,
    position: "relative",
  },
  preview: {
    width: 84,
    height: 84,
    borderRadius: 10,
  },
  removeBtn: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },
  removeBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  submitBtn: {
    marginTop: 12,
    backgroundColor: "#1f6fbf",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
  },
  submitText: {
    color: "#fff",
    fontWeight: "600",
  },
});
