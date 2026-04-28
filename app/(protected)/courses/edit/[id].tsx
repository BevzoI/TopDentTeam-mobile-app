import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import API from "../../../../src/api/api";

interface UserItem {
  _id: string;
  name?: string;
  email?: string;
}

interface GroupItem {
  _id: string;
  name: string;
}

export default function EditCourseScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [publish, setPublish] = useState<"show" | "hide">("hide");
  const [visibility, setVisibility] = useState<"all" | "users" | "groups">("all");

  const [users, setUsers] = useState<UserItem[]>([]);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [courseRes, usersRes, groupsRes] = await Promise.all([
        API.get(`/courses/${id}`),
        API.get("/users"),
        API.get("/groups"),
      ]);

      if (usersRes.data?.users) setUsers(usersRes.data.users);
      if (groupsRes.data?.data) setGroups(groupsRes.data.data);

      if (courseRes.data?.status === "success") {
        const item = courseRes.data.data;
        setTitle(item.title || "");
        setDescription(item.description || "");
        setLocation(item.location || "");
        setDateTime(item.dateTime || "");
        setPublish(item.publish || "hide");
        setVisibility(item.visibility || "all");
        setSelectedUsers(item.specificUsers?.map((u: any) => u._id || u) || []);
        setSelectedGroups(item.specificGroups?.map((g: any) => g._id || g) || []);
      }
    } catch (error) {
      console.log("Load edit course error:", error);
      Alert.alert("Chyba", "Nepodařilo se načíst kurz");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    void loadData();
  }, [id, loadData]);

  const toggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId) ? prev.filter((x) => x !== userId) : [...prev, userId]
    );
  };

  const toggleGroup = (groupId: string) => {
    setSelectedGroups((prev) =>
      prev.includes(groupId) ? prev.filter((x) => x !== groupId) : [...prev, groupId]
    );
  };

  const submitCourse = async () => {
    if (!title.trim()) {
      Alert.alert("Chyba", "Název je povinný");
      return;
    }

    if (!dateTime.trim()) {
      Alert.alert("Chyba", "Datum a čas jsou povinné");
      return;
    }

    if (visibility === "users" && selectedUsers.length === 0) {
      Alert.alert("Chyba", "Vyberte alespoň jednoho uživatele");
      return;
    }

    if (visibility === "groups" && selectedGroups.length === 0) {
      Alert.alert("Chyba", "Vyberte alespoň jednu skupinu");
      return;
    }

    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        dateTime,
        publish,
        visibility,
        specificUsers: visibility === "users" ? selectedUsers : [],
        specificGroups: visibility === "groups" ? selectedGroups : [],
      };

      const res = await API.patch(`/courses/${id}`, payload);

      if (res.data?.status === "success") {
        Alert.alert("OK", "Kurz byl upraven");
        router.replace("/(protected)/courses");
      } else {
        Alert.alert("Chyba", "Nepodařilo se upravit kurz");
      }
    } catch (error) {
      console.log("Update course error:", error);
      Alert.alert("Chyba", "Nepodařilo se upravit kurz");
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <Text>Načítám...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Upravit kurz</Text>

      <Text style={styles.label}>Název kurzu</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} />

      <Text style={styles.label}>Popis</Text>
      <TextInput
        style={[styles.input, styles.textarea]}
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <Text style={styles.label}>Místo konání</Text>
      <TextInput style={styles.input} value={location} onChangeText={setLocation} />

      <Text style={styles.label}>Datum a čas</Text>
      <TextInput style={styles.input} value={dateTime} onChangeText={setDateTime} />

      <Text style={styles.label}>Zobrazení</Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.option, publish === "show" && styles.optionActive]}
          onPress={() => setPublish("show")}
        >
          <Text style={styles.optionText}>Zobrazit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.option, publish === "hide" && styles.optionActive]}
          onPress={() => setPublish("hide")}
        >
          <Text style={styles.optionText}>Skrýt</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Kdo uvidí kurz?</Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.option, visibility === "all" && styles.optionActive]}
          onPress={() => setVisibility("all")}
        >
          <Text style={styles.optionText}>Všichni</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.option, visibility === "groups" && styles.optionActive]}
          onPress={() => setVisibility("groups")}
        >
          <Text style={styles.optionText}>Skupiny</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.option, visibility === "users" && styles.optionActive]}
          onPress={() => setVisibility("users")}
        >
          <Text style={styles.optionText}>Uživatelé</Text>
        </TouchableOpacity>
      </View>

      {visibility === "groups" ? (
        <>
          <Text style={styles.label}>Vyberte skupiny</Text>
          <View style={styles.wrap}>
            {groups.map((g) => {
              const selected = selectedGroups.includes(g._id);
              return (
                <TouchableOpacity
                  key={g._id}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => toggleGroup(g._id)}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {g.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      ) : null}

      {visibility === "users" ? (
        <>
          <Text style={styles.label}>Vyberte uživatele</Text>
          <View style={styles.wrap}>
            {users.map((u) => {
              const selected = selectedUsers.includes(u._id);
              return (
                <TouchableOpacity
                  key={u._id}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => toggleUser(u._id)}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {u.name || u.email || "Uživatel"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      ) : null}

      <TouchableOpacity style={styles.button} onPress={submitCourse}>
        <Text style={styles.buttonText}>Uložit změny</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f4f6f9",
  },
  container: { flex: 1, backgroundColor: "#f4f6f9" },
  content: { padding: 16, paddingBottom: 30 },
  pageTitle: { fontSize: 22, fontWeight: "700", marginBottom: 16, color: "#111827" },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 8, marginTop: 10, color: "#374151" },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 12,
  },
  textarea: { minHeight: 100, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 },
  option: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  optionActive: { backgroundColor: "#1f6fbf", borderColor: "#1f6fbf" },
  optionText: { color: "#111827", fontWeight: "600" },
  chip: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipSelected: {
    backgroundColor: "#1f6fbf",
    borderColor: "#1f6fbf",
  },
  chipText: { color: "#111827" },
  chipTextSelected: { color: "#fff" },
  button: {
    marginTop: 24,
    backgroundColor: "#1f6fbf",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});