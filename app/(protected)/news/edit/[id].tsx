import { useLocalSearchParams, useRouter } from "expo-router";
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
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import API from "../../../../src/api/api";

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

interface NewImage {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
}

interface ExistingAttachment {
  url: string;
  name?: string;
  type?: string;
}

export default function EditNews() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [mode, setMode] = useState<Mode>("all");
  const [publish, setPublish] = useState<"show" | "hide">("show");

  const [users, setUsers] = useState<UserItem[]>([]);
  const [groups, setGroups] = useState<GroupItem[]>([]);

  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);

  const [existingAttachments, setExistingAttachments] = useState<
    ExistingAttachment[]
  >([]);
  const [newImages, setNewImages] = useState<NewImage[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void Promise.all([loadUsers(), loadGroups(), loadNews()]);
  }, []);

  const loadUsers = async () => {
    try {
      const res = await API.get("/users");
      const data = res.data?.users || res.data?.data || [];
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log("Load users error:", error);
      setUsers([]);
    }
  };

  const loadGroups = async () => {
    try {
      const res = await API.get("/groups");
      const data = res.data?.groups || res.data?.data || [];
      setGroups(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log("Load groups error:", error);
      setGroups([]);
    }
  };

  const loadNews = async () => {
    try {
      const res = await API.get(`/news/${id}`);
      const item = res.data.data;

      setTitle(item.title || "");
      setText(item.text || "");
      setMode((item.visibility || "all") as Mode);
      setPublish(item.publish || "show");
      setSelectedUsers((item.specificUsers || []).map((u: any) => u._id || u));
      setSelectedGroups(
        (item.specificGroups || []).map((g: any) => g._id || g),
      );
      setExistingAttachments(item.attachments || []);
    } catch (error) {
      console.log("Load one news error:", error);
      Alert.alert("Chyba", "Nepodařilo se načíst novinku");
    } finally {
      setLoading(false);
    }
  };

  const toggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const toggleGroup = (groupId: string) => {
    setSelectedGroups((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId],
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

      const manipulated = await ImageManipulator.manipulateAsync(
        asset.uri,
        [],
        {
          compress: 0.8,
          format: ImageManipulator.SaveFormat.JPEG,
        },
      );

      setNewImages((prev) => [
        ...prev,
        {
          uri: manipulated.uri,
          mimeType: "image/jpeg",
          fileName: `photo_${Date.now()}.jpg`,
        },
      ]);
    }
  };

  const removeNewImage = (uri: string) => {
    setNewImages((prev) => prev.filter((img) => img.uri !== uri));
  };

  const handleSave = async () => {
    if (!title.trim() || !text.trim()) {
      Alert.alert("Chyba", "Vyplňte název a text");
      return;
    }

    if (mode === "users" && selectedUsers.length === 0) {
      Alert.alert("Chyba", "Vyberte alespoň jednoho uživatele");
      return;
    }

    if (mode === "groups" && selectedGroups.length === 0) {
      Alert.alert("Chyba", "Vyberte alespoň jednu skupinu");
      return;
    }

    setSaving(true);

    try {
      const formData = new FormData();

      formData.append("title", title.trim());
      formData.append("text", text.trim());
      formData.append("publish", publish);
      formData.append("visibility", mode);

      if (mode === "users") {
        formData.append("specificUsers", JSON.stringify(selectedUsers));
      }

      if (mode === "groups") {
        formData.append("specificGroups", JSON.stringify(selectedGroups));
      }

      newImages.forEach((img, index) => {
        formData.append("files", {
          uri: img.uri,
          name: img.fileName || `photo_${Date.now()}_${index}.jpg`,
          type: img.mimeType || "image/jpeg",
        } as any);
      });

      await API.patch(`/news/${id}`, formData);

      Alert.alert(
        "OK",
        "Novinka byla upravena.\nNové fotky byly přidány. Stávající přílohy zůstaly zachovány.",
      );
      router.replace("/news");
    } catch (error: any) {
      console.log(
        "Update news error:",
        error.response?.data || error.message || error,
      );
      Alert.alert(
        "Chyba",
        error.response?.data?.error ||
          error.response?.data?.message ||
          "Nepodařilo se upravit novinku",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text>Načítám...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Upravit novinku</Text>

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

      <Text style={styles.sectionTitle}>Publikace</Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.option, publish === "show" && styles.active]}
          onPress={() => setPublish("show")}
        >
          <Text
            style={publish === "show" ? styles.activeText : styles.optionText}
          >
            Zobrazeno
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.option, publish === "hide" && styles.active]}
          onPress={() => setPublish("hide")}
        >
          <Text
            style={publish === "hide" ? styles.activeText : styles.optionText}
          >
            Skryto
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Viditelnost</Text>
      <View style={styles.row}>
        {(["all", "users", "groups"] as Mode[]).map((m) => (
          <TouchableOpacity
            key={m}
            style={[styles.option, mode === m && styles.active]}
            onPress={() => setMode(m)}
          >
            <Text style={mode === m ? styles.activeText : styles.optionText}>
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
          <Text style={styles.sectionTitle}>Vybraní uživatelé</Text>
          <FlatList
            data={users}
            keyExtractor={(item) =>
              item._id || item.id || Math.random().toString()
            }
            style={styles.list}
            renderItem={({ item }) => {
              const userId = item._id || item.id!;
              const selected = selectedUsers.includes(userId);

              return (
                <TouchableOpacity
                  style={[styles.item, selected && styles.selected]}
                  onPress={() => toggleUser(userId)}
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
          <Text style={styles.sectionTitle}>Vybrané skupiny</Text>
          <FlatList
            data={groups}
            keyExtractor={(item) =>
              item._id || item.id || Math.random().toString()
            }
            style={styles.list}
            renderItem={({ item }) => {
              const groupId = item._id || item.id!;
              const selected = selectedGroups.includes(groupId);

              return (
                <TouchableOpacity
                  style={[styles.item, selected && styles.selected]}
                  onPress={() => toggleGroup(groupId)}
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

      <Text style={styles.sectionTitle}>Stávající přílohy</Text>
      <FlatList
        horizontal
        data={existingAttachments}
        keyExtractor={(_, index) => `existing-${index}`}
        renderItem={({ item }) =>
          item.type === "image" ? (
            <Image source={{ uri: item.url }} style={styles.preview} />
          ) : (
            <View style={[styles.preview, styles.fileBox]}>
              <Text>📎</Text>
              <Text
                numberOfLines={2}
                style={{ fontSize: 10, textAlign: "center" }}
              >
                {item.name || "Soubor"}
              </Text>
            </View>
          )
        }
        style={{ marginBottom: 12 }}
      />

      <TouchableOpacity style={styles.addImageBtn} onPress={pickImage}>
        <Text style={styles.addImageBtnText}>📷 Přidat nové fotky</Text>
      </TouchableOpacity>

      <FlatList
        horizontal
        data={newImages}
        keyExtractor={(item) => item.uri}
        renderItem={({ item }) => (
          <View style={styles.previewWrap}>
            <Image source={{ uri: item.uri }} style={styles.preview} />
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => removeNewImage(item.uri)}
            >
              <Text style={styles.removeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        )}
        style={{ marginBottom: 12 }}
      />

      <TouchableOpacity
        style={[styles.button, saving && { opacity: 0.7 }]}
        onPress={handleSave}
        disabled={saving}
      >
        <Text style={styles.buttonText}>
          {saving ? "Ukládám..." : "Uložit změny"}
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
  sectionTitle: {
    fontWeight: "700",
    marginBottom: 8,
    marginTop: 6,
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
  row: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  option: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#e0e0e0",
    borderRadius: 10,
  },
  optionText: {
    color: "#000",
  },
  active: {
    backgroundColor: "#1f6fbf",
  },
  activeText: {
    color: "#fff",
    fontWeight: "600",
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
  previewWrap: {
    marginRight: 10,
    position: "relative",
  },
  preview: {
    width: 84,
    height: 84,
    borderRadius: 10,
    marginRight: 10,
  },
  fileBox: {
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    padding: 6,
  },
  removeBtn: {
    position: "absolute",
    top: -6,
    right: 2,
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
  addImageBtn: {
    backgroundColor: "#1f6fbf",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 12,
  },
  addImageBtnText: {
    color: "#fff",
    fontWeight: "600",
  },
  button: {
    marginTop: 10,
    backgroundColor: "#1f6fbf",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
});
