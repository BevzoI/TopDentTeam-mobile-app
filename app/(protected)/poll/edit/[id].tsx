import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import API from "../../../../src/api/api";

type UserItem = {
  _id: string;
  name?: string;
  email?: string;
};

type GroupItem = {
  _id: string;
  name: string;
};

export default function EditPollScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [publish, setPublish] = useState<"show" | "hide">("hide");
  const [visibility, setVisibility] = useState<"all" | "users" | "groups">(
    "all",
  );

  const [users, setUsers] = useState<UserItem[]>([]);
  const [groups, setGroups] = useState<GroupItem[]>([]);

  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);

  const [options, setOptions] = useState(["", ""]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [pollRes, usersRes, groupsRes] = await Promise.all([
          API.get(`/poll/${id}`),
          API.get("/users"),
          API.get("/groups"),
        ]);

        const poll = pollRes.data?.data;

        setUsers(usersRes.data?.users || []);
        setGroups(groupsRes.data?.data || []);

        if (poll) {
          setTitle(poll.title || "");
          setDescription(poll.description || "");
          setPublish(poll.publish || "hide");
          setVisibility(poll.visibility || "all");
          setSelectedUsers(
            Array.isArray(poll.specificUsers)
              ? poll.specificUsers.map((u: any) => u._id || u)
              : [],
          );
          setSelectedGroups(
            Array.isArray(poll.specificGroups)
              ? poll.specificGroups.map((g: any) => g._id || g)
              : [],
          );
          setOptions(
            Array.isArray(poll.options) && poll.options.length >= 2
              ? poll.options
              : ["", ""],
          );
        }
      } catch (error) {
        console.log("Load edit poll error:", error);
        Alert.alert("Chyba", "Nepodařilo se načíst dotazník");
      } finally {
        setLoading(false);
      }
    };

    void loadData();
  }, [id]);

  const toggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((x) => x !== userId)
        : [...prev, userId],
    );
  };

  const toggleGroup = (groupId: string) => {
    setSelectedGroups((prev) =>
      prev.includes(groupId)
        ? prev.filter((x) => x !== groupId)
        : [...prev, groupId],
    );
  };

  const updateOption = (index: number, value: string) => {
    setOptions((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const addOption = () => {
    setOptions((prev) => [...prev, ""]);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const savePoll = async () => {
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);

    if (!title.trim()) {
      Alert.alert("Chyba", "Vyplňte název dotazníku");
      return;
    }

    if (cleanOptions.length < 2) {
      Alert.alert("Chyba", "Přidejte alespoň 2 možnosti odpovědi");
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
        publish,
        visibility,
        specificUsers: visibility === "users" ? selectedUsers : [],
        specificGroups: visibility === "groups" ? selectedGroups : [],
        options: cleanOptions,
      };

      const res = await API.patch(`/poll/${id}`, payload);

      if (res.data?.status === "success") {
        Alert.alert("OK", "Dotazník byl upraven");
        router.replace("/(protected)/poll" as any);
      } else {
        Alert.alert("Chyba", "Nepodařilo se upravit dotazník");
      }
    } catch (error: any) {
      console.log("Update poll error:", error.response?.data || error.message);
      Alert.alert(
        "Chyba",
        error.response?.data?.message || "Nepodařilo se upravit dotazník",
      );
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Upravit dotazník</Text>

      <Text style={styles.label}>Název</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        style={styles.input}
        placeholder="Název dotazníku"
      />

      <Text style={styles.label}>Popis</Text>
      <TextInput
        value={description}
        onChangeText={setDescription}
        style={[styles.input, styles.textarea]}
        placeholder="Popis"
        multiline
      />

      <View style={styles.rowBetween}>
        <Text style={styles.label}>Zobrazit</Text>
        <Switch
          value={publish === "show"}
          onValueChange={(val) => setPublish(val ? "show" : "hide")}
        />
      </View>

      <Text style={styles.sectionTitle}>Kdo uvidí dotazník?</Text>

      <View style={styles.segmentRow}>
        {["all", "users", "groups"].map((item) => (
          <TouchableOpacity
            key={item}
            style={[
              styles.segmentButton,
              visibility === item && styles.segmentButtonActive,
            ]}
            onPress={() => setVisibility(item as "all" | "users" | "groups")}
          >
            <Text
              style={[
                styles.segmentText,
                visibility === item && styles.segmentTextActive,
              ]}
            >
              {item === "all"
                ? "Všichni"
                : item === "users"
                  ? "Uživatelé"
                  : "Skupiny"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {visibility === "users" ? (
        <>
          <Text style={styles.sectionTitle}>Vyberte uživatele</Text>
          <View style={styles.chipsWrap}>
            {users.map((u) => {
              const selected = selectedUsers.includes(u._id);
              return (
                <TouchableOpacity
                  key={u._id}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => toggleUser(u._id)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {u.name || u.email}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      ) : null}

      {visibility === "groups" ? (
        <>
          <Text style={styles.sectionTitle}>Vyberte skupiny</Text>
          <View style={styles.chipsWrap}>
            {groups.map((g) => {
              const selected = selectedGroups.includes(g._id);
              return (
                <TouchableOpacity
                  key={g._id}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => toggleGroup(g._id)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selected && styles.chipTextSelected,
                    ]}
                  >
                    {g.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      ) : null}

      <Text style={styles.sectionTitle}>Možnosti odpovědí</Text>

      {options.map((option, index) => (
        <View key={index} style={styles.optionRow}>
          <TextInput
            value={option}
            onChangeText={(value) => updateOption(index, value)}
            style={[styles.input, styles.optionInput]}
            placeholder={`Možnost ${index + 1}`}
          />

          <TouchableOpacity
            style={styles.removeBtn}
            onPress={() => removeOption(index)}
          >
            <Text style={styles.removeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>
      ))}

      <TouchableOpacity style={styles.addOptionBtn} onPress={addOption}>
        <Text style={styles.addOptionBtnText}>+ Přidat možnost</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.saveBtn} onPress={savePoll}>
        <Text style={styles.saveBtnText}>Uložit změny</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "#f4f6f9",
  },
  container: { flex: 1, backgroundColor: "#f4f6f9" },
  content: { padding: 16, paddingBottom: 40 },
  pageTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: "#374151",
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 12,
  },
  textarea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginTop: 18,
    marginBottom: 10,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
  },
  segmentButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  segmentButtonActive: {
    backgroundColor: "#1f6fbf",
    borderColor: "#1f6fbf",
  },
  segmentText: {
    color: "#111827",
    fontWeight: "600",
  },
  segmentTextActive: {
    color: "#fff",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  chipSelected: {
    backgroundColor: "#1f6fbf",
    borderColor: "#1f6fbf",
  },
  chipText: {
    color: "#111827",
  },
  chipTextSelected: {
    color: "#fff",
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  optionInput: {
    flex: 1,
  },
  removeBtn: {
    marginLeft: 8,
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#ef4444",
    justifyContent: "center",
    alignItems: "center",
  },
  removeBtnText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  addOptionBtn: {
    marginTop: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#dbeafe",
    alignItems: "center",
  },
  addOptionBtnText: {
    color: "#1d4ed8",
    fontWeight: "700",
  },
  saveBtn: {
    marginTop: 20,
    backgroundColor: "#1f6fbf",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  saveBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
