import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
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

interface GroupItem {
  _id: string;
  id?: string;
  name: string;
}

export default function EditUserScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [clinic, setClinic] = useState("");
  const [role, setRole] = useState<"admin" | "user">("user");
  const [isActive, setIsActive] = useState(true);
  const [password, setPassword] = useState("");

  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [userRes, groupsRes] = await Promise.all([
        API.get(`/users/${id}`),
        API.get("/groups"),
      ]);

      if (groupsRes.data?.status === "success") {
        setGroups(groupsRes.data.data || []);
      }

      if (userRes.data?.status === "success") {
        const user = userRes.data.user;

        setName(user.name || "");
        setEmail(user.email || "");
        setPhone(user.phone || "");
        setClinic(user.clinic || "");
        setRole(user.role || "user");
        setIsActive(Boolean(user.isActive));
        setSelectedGroups(
          Array.isArray(user.groups)
            ? user.groups.map((g: any) => g._id || g.id || g)
            : []
        );
      }
    } catch (error) {
      console.log("Load edit user error:", error);
      Alert.alert("Chyba", "Nepodařilo se načíst uživatele");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    void loadData();
  }, [id, loadData]);

  const toggleGroup = (groupId: string) => {
    setSelectedGroups((prev) =>
      prev.includes(groupId)
        ? prev.filter((x) => x !== groupId)
        : [...prev, groupId]
    );
  };

  const saveUser = async () => {
    if (!email.trim()) {
      Alert.alert("Chyba", "Email je povinný");
      return;
    }

    try {
      const payload: any = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        clinic: clinic.trim(),
        role,
        isActive,
        groups: selectedGroups,
      };

      if (password.trim()) {
        payload.password = password.trim();
      }

      const res = await API.patch(`/users/${id}`, payload);

      if (res.data?.status === "success") {
        Alert.alert("OK", "Uživatel byl upraven");
        router.replace("/(protected)/users");
      } else {
        Alert.alert("Chyba", "Nepodařilo se upravit uživatele");
      }
    } catch (error: any) {
      console.log("Save user error:", error.response?.data || error.message);
      Alert.alert(
        "Chyba",
        error.response?.data?.message || "Nepodařilo se upravit uživatele"
      );
    }
  };

  const deleteUser = async () => {
    Alert.alert("Smazat uživatele?", "Tuto akci nelze vrátit zpět.", [
      { text: "Zrušit", style: "cancel" },
      {
        text: "Smazat",
        style: "destructive",
        onPress: async () => {
          try {
            const res = await API.delete(`/users/${id}`);

            if (res.data?.status === "success") {
              Alert.alert("OK", "Uživatel byl smazán");
              router.replace("/(protected)/users");
            } else {
              Alert.alert("Chyba", "Nepodařilo se smazat uživatele");
            }
          } catch (error) {
            console.log("Delete user error:", error);
            Alert.alert("Chyba", "Nepodařilo se smazat uživatele");
          }
        },
      },
    ]);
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
      <Text style={styles.pageTitle}>Upravit uživatele</Text>

      <Text style={styles.label}>Jméno</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} />

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <Text style={styles.label}>Telefon</Text>
      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />

      <Text style={styles.label}>Klinika</Text>
      <TextInput style={styles.input} value={clinic} onChangeText={setClinic} />

      <Text style={styles.label}>Role</Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.option, role === "user" && styles.optionActive]}
          onPress={() => setRole("user")}
        >
          <Text style={styles.optionText}>User</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.option, role === "admin" && styles.optionActive]}
          onPress={() => setRole("admin")}
        >
          <Text style={styles.optionText}>Admin</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.switchRow}>
        <Text style={styles.labelNoMargin}>Aktivní účet</Text>
        <Switch value={isActive} onValueChange={setIsActive} />
      </View>

      <Text style={styles.label}>Nové heslo</Text>
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="Vyplň jen pokud chceš změnit heslo"
      />

      <Text style={styles.label}>Skupiny</Text>
      <View style={styles.wrap}>
        {groups.map((group) => {
          const selected = selectedGroups.includes(group._id);

          return (
            <TouchableOpacity
              key={group._id}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => toggleGroup(group._id)}
            >
              <Text
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {group.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={styles.button} onPress={saveUser}>
        <Text style={styles.buttonText}>Uložit změny</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteButton} onPress={deleteUser}>
        <Text style={styles.buttonText}>Smazat uživatele</Text>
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
  container: {
    flex: 1,
    backgroundColor: "#f4f6f9",
  },
  content: {
    padding: 16,
    paddingBottom: 30,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 16,
    color: "#111827",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 10,
    color: "#374151",
  },
  labelNoMargin: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 12,
  },
  row: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
  },
  option: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  optionActive: {
    backgroundColor: "#1f6fbf",
    borderColor: "#1f6fbf",
  },
  optionText: {
    color: "#111827",
    fontWeight: "600",
  },
  switchRow: {
    marginTop: 14,
    marginBottom: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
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
  chipText: {
    color: "#111827",
  },
  chipTextSelected: {
    color: "#fff",
  },
  button: {
    marginTop: 24,
    backgroundColor: "#1f6fbf",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  deleteButton: {
    marginTop: 12,
    backgroundColor: "#ef4444",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});