import { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { router } from "expo-router";
import API from "../../../src/api/api";

export default function ChatList() {
  const [chats, setChats] = useState<any[]>([]);

  useEffect(() => {
    loadChats();
  }, []);

  const loadChats = async () => {
    try {
      const res = await API.get("/chat");

      if (res.data.status === "success") {
        setChats(res.data.chats);
      }
    } catch (err) {
      console.log("Load chats error", err);
    }
  };

  const openChat = (chatId: string) => {
    router.push(`/chat/${chatId}`);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={chats}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.chatItem}
            onPress={() => openChat(item._id)}
          >
            <Text style={styles.chatTitle}>{item.name || "Chat"}</Text>
            {item.lastMessage && (
              <Text style={styles.lastMessage}>{item.lastMessage.content}</Text>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  chatItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  chatTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  lastMessage: {
    color: "gray",
    marginTop: 5,
  },
});
