import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View, Text, TextInput, Button } from "react-native";

export default function InviteScreen() {
  const { token } = useLocalSearchParams();

  const [password, setPassword] = useState("");

  const handleSetPassword = async () => {
    try {
      const res = await fetch(
        "https://top-dent-diploma.vercel.app/auth/set-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            password,
          }),
        }
      );

      const data = await res.json();

      console.log("RESULT:", data);

      if (data.token) {
        alert("Účet aktivován ✅");
        // 👉 тут потім додамо автологін
      }

    } catch (e) {
      console.log("ERROR:", e);
    }
  };

  return (
    <View style={{ padding: 20 }}>
      <Text>Aktivace účtu</Text>

      <TextInput
        placeholder="Zadejte heslo"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        style={{ borderWidth: 1, marginVertical: 10, padding: 10 }}
      />

      <Button title="Potvrdit" onPress={handleSetPassword} />
    </View>
  );
}