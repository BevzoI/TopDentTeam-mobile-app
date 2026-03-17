import { Stack } from "expo-router";
import { AuthProvider } from "../src/context/AuthContext";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

function CustomHeader() {
const router = useRouter();

return (
<View style={styles.header}>
{/* Logo */}
<Text style={styles.logo}>🦷</Text>

{/* Title */}
<Text style={styles.title}>TopDentTeam</Text>

{/* Avatar */}
<TouchableOpacity onPress={() => router.push("/(protected)/profile")}>
<Image
source={{
uri: "https://i.pravatar.cc/100",
}}
style={styles.avatar}
/>
</TouchableOpacity>
</View>
);
}

export default function RootLayout() {
return (
<AuthProvider>
<Stack
screenOptions={{
header: () => <CustomHeader />,
}}
/>
</AuthProvider>
);
}

const styles = StyleSheet.create({
header: {
height: 90,
backgroundColor: "#1f6fbf",
flexDirection: "row",
alignItems: "flex-end",
justifyContent: "space-between",
paddingHorizontal: 20,
paddingBottom: 15,
},
logo: {
fontSize: 28,
color: "#fff",
},
title: {
color: "#fff",
fontSize: 18,
fontWeight: "600",
},
avatar: {
width: 40,
height: 40,
borderRadius: 20,
},
});