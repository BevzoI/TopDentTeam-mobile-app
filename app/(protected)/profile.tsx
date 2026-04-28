import * as ImagePicker from "expo-image-picker";
import { useCallback, useContext, useEffect, useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
} from "react-native";
import API from "../../src/api/api";
import { AuthContext } from "../../src/context/AuthContext";

export default function ProfileScreen() {
  const { user, updateUser } = useContext(AuthContext);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [avatar, setAvatar] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      const res = await API.get("/users/me");
      const profile = res.data.data;

      setName(profile.name || "");
      setEmail(profile.email || "");
      setPhone(profile.phone || "");
      setAvatar(profile.avatar || "");

      await updateUser({
        avatar: profile.avatar || "",
        phone: profile.phone || "",
        name: profile.name || "",
        email: profile.email || "",
      });
    } catch (error: any) {
      console.log("Load profile error:", error.response?.data || error.message);
      Alert.alert("Chyba", "Nepodařilo se načíst profil");
    }
  }, [updateUser]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const saveProfile = async () => {
    try {
      const res = await API.patch("/users/me", { phone });
      const updated = res.data.data;

      setPhone(updated.phone || "");
      await updateUser({
        avatar: updated.avatar || "",
        phone: updated.phone || "",
        name: updated.name || "",
        email: updated.email || "",
      });

      Alert.alert("OK", "Profil byl upraven");
    } catch (error: any) {
      console.log("Save profile error:", error.response?.data || error.message);
      Alert.alert(
        "Chyba",
        error.response?.data?.message || "Nepodařilo se uložit profil"
      );
    }
  };

  const changePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert("Chyba", "Vyplňte aktuální a nové heslo");
      return;
    }

    try {
      await API.patch("/users/me/password", {
        currentPassword,
        newPassword,
      });

      setCurrentPassword("");
      setNewPassword("");

      Alert.alert("OK", "Heslo bylo změněno");
    } catch (error: any) {
      console.log(
        "Change password error:",
        error.response?.data || error.message
      );
      Alert.alert(
        "Chyba",
        error.response?.data?.message || "Nepodařilo se změnit heslo"
      );
    }
  };

  const pickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
        allowsEditing: true,
        aspect: [1, 1],
      });

      if (result.canceled) return;

      const asset = result.assets[0];

      const formData = new FormData();
      formData.append("file", {
        uri: asset.uri,
        name: asset.fileName || `avatar_${Date.now()}.jpg`,
        type: asset.mimeType || "image/jpeg",
      } as any);

      const res = await API.post("/users/me/avatar", formData);
      const updated = res.data.data;

      if (!updated?.avatar) {
        Alert.alert("Chyba", "Server nevrátil nový avatar");
        return;
      }

      setAvatar(updated.avatar);

      await updateUser({
        avatar: updated.avatar,
        phone: updated.phone || phone,
        name: updated.name || name,
        email: updated.email || email,
      });

      Alert.alert("OK", "Avatar byl změněn");
    } catch (error: any) {
      console.log(
        "Upload avatar error:",
        error.response?.data || error.message
      );
      Alert.alert(
        "Chyba",
        error.response?.data?.message || "Nepodařilo se nahrát avatar"
      );
    }
  };

  const avatarUri =
    avatar || user?.avatar || "https://via.placeholder.com/150";

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Profil</Text>

      <TouchableOpacity style={styles.avatarCard} onPress={pickAvatar}>
        <Image source={{ uri: avatarUri }} style={styles.avatar} />
        <Text style={styles.avatarButtonText}>Změnit avatar</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Informace o sobě</Text>
      <Text style={styles.label}>Jméno</Text>
      <TextInput value={name} editable={false} style={styles.inputDisabled} />

      <Text style={styles.label}>Email</Text>
      <TextInput value={email} editable={false} style={styles.inputDisabled} />

      <Text style={styles.label}>Telefon</Text>
      <TextInput
        value={phone}
        onChangeText={setPhone}
        style={styles.input}
        placeholder="Telefon"
      />

      <TouchableOpacity style={styles.button} onPress={saveProfile}>
        <Text style={styles.buttonText}>Uložit profil</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Změna hesla</Text>

      <Text style={styles.label}>Aktuální heslo</Text>
      <TextInput
        value={currentPassword}
        onChangeText={setCurrentPassword}
        style={styles.input}
        secureTextEntry
        placeholder="Aktuální heslo"
      />

      <Text style={styles.label}>Nové heslo</Text>
      <TextInput
        value={newPassword}
        onChangeText={setNewPassword}
        style={styles.input}
        secureTextEntry
        placeholder="Nové heslo"
      />

      <TouchableOpacity style={styles.button} onPress={changePassword}>
        <Text style={styles.buttonText}>Změnit heslo</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
    textAlign: "center",
    marginBottom: 16,
    color: "#111827",
  },
  avatarCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    marginBottom: 16,
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 14,
    color: "#111827",
  },
  label: {
    fontSize: 13,
    color: "#6b7280",
    marginBottom: 6,
    marginTop: 6,
  },
  input: {
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  inputDisabled: {
    backgroundColor: "#eef2f7",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    color: "#6b7280",
  },
  button: {
    backgroundColor: "#1f6fbf",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
  },
  avatarButtonText: {
    color: "#1f6fbf",
    fontWeight: "600",
  },
});