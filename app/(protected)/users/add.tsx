import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import API from "../../../src/api/api";

interface GroupItem {
  _id: string;
  id?: string;
  name: string;
}

export default function AddUserScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"admin" | "user">("user");

  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  useEffect(() => {
    void loadGroups();
  }, []);

  const loadGroups = async () => {
    try {
      const res = await API.get("/groups");
      console.log("GROUPS RESPONSE:", res.data);

      if (res.data?.status === "success") {
        setGroups(res.data.data || []);
      }
    } catch (error) {
      console.log("Load groups error:", error);
    } finally {
      setLoadingGroups(false);
    }
  };

  const toggleGroup = (groupId: string) => {
    setSelectedGroups((prev) =>
      prev.includes(groupId)
        ? prev.filter((x) => x !== groupId)
        : [...prev, groupId],
    );
  };

  const createUser = async () => {
    if (!email.trim()) {
      Alert.alert("Chyba", "Email je povinný");
      return;
    }

    try {
      const payload = {
        email: email.trim(),
        phone: phone.trim(),
        role,
        groups: selectedGroups,
      };

      const res = await API.post("/users", payload);
      console.log("CREATE USER RESPONSE:", res.data);

      if (res.data?.status !== "success") {
        Alert.alert(
          "Chyba",
          res.data?.message || "Nepodařilo se vytvořit uživatele",
        );
        return;
      }

      if (res.data?.emailSent === true) {
        Alert.alert("OK", "Pozvánka byla odeslána", [
          {
            text: "OK",
            onPress: () => router.replace("/(protected)/users"),
          },
        ]);
        return;
      }

      const inviteLink = res.data?.inviteLink || "";
      const emailError = res.data?.emailError || "Email nebyl odeslán.";

      Alert.alert(
        "Uživatel vytvořen",
        inviteLink
          ? `Uživatel byl vytvořen, ale email nebyl odeslán.\n\nDůvod: ${emailError}\n\nInvite link:\n${inviteLink}`
          : `Uživatel byl vytvořen, ale email nebyl odeslán.\n\nDůvod: ${emailError}`,
        [
          {
            text: "OK",
            onPress: () => router.replace("/(protected)/users"),
          },
        ],
      );
    } catch (error: any) {
      console.log("Create user error:", error.response?.data || error.message);
      Alert.alert(
        "Chyba",
        error.response?.data?.message || "Nepodařilo se vytvořit uživatele",
      );
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Přidat uživatele</Text>

      <Text style={styles.infoText}>
        Uživatel dostane e-mail s odkazem pro aktivaci účtu a nastavení hesla.
      </Text>

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder="email@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <Text style={styles.label}>Telefon</Text>
      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        placeholder="+420 777 123 456"
        keyboardType="phone-pad"
      />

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

      <Text style={styles.label}>Skupiny</Text>

      {loadingGroups ? (
        <Text style={styles.helper}>Načítám skupiny...</Text>
      ) : (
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
      )}

      <TouchableOpacity style={styles.button} onPress={createUser}>
        <Text style={styles.buttonText}>Vytvořit a poslat pozvánku</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f6f9" },
  content: { padding: 16, paddingBottom: 30 },
  pageTitle: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 10,
    color: "#111827",
  },
  infoText: {
    color: "#4b5563",
    marginBottom: 16,
    lineHeight: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 10,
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
  helper: {
    color: "#6b7280",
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
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
    textAlign: "center",
  },
});
