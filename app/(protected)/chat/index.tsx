import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import API from "../../../src/api/api";

type ChatItem = {
  _id: string;
  id?: string;
  title?: string;
  name?: string;
  unreadCount?: number;
  lastMessage?: {
    content?: string;
    attachments?: {
      url: string;
      type: string;
      name?: string;
    }[];
    isDeletedForEveryone?: boolean;
    createdAt?: string;
  } | null;
};

export default function ChatList() {
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [loading, setLoading] = useState(true);

  const router = useRouter();

  const loadChats = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/chat");

      if (res.data.status === "success") {
        setChats(res.data.chats || []);
      } else {
        setChats([]);
      }
    } catch (err) {
      console.log("Load chats error", err);
      setChats([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadChats();
    }, [loadChats]),
  );

  const getLastMessageText = (chat: ChatItem) => {
    const last = chat.lastMessage;
    if (!last) return "Žádné zprávy";

    if (last.isDeletedForEveryone) {
      return "Zpráva byla smazána";
    }

    if (last.content?.trim()) {
      return last.content;
    }

    const attachments = Array.isArray(last.attachments) ? last.attachments : [];
    const image = attachments.find((a) => a.type === "image");
    if (image) return "📷 Fotka";

    const audio = attachments.find((a) => a.type === "audio");
    if (audio) return "🎤 Hlasová zpráva";

    return "Příloha";
  };

  const renderItem = ({ item }: { item: ChatItem }) => {
    const unreadCount = Number(item.unreadCount || 0);
    const isUnread = unreadCount > 0;

    return (
      <TouchableOpacity
        style={[styles.chatItem, isUnread && styles.unreadChat]}
        onPress={() => router.push(`/(protected)/chat/${item._id}` as any)}
      >
        <View style={styles.chatTopRow}>
          <Text style={[styles.chatTitle, isUnread && styles.chatTitleUnread]}>
            {item.title || item.name || "Chat"}
          </Text>

          {isUnread ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>
                {unreadCount > 99 ? "99+" : unreadCount}
              </Text>
            </View>
          ) : null}
        </View>

        <Text
          style={[styles.lastMessage, isUnread && styles.lastMessageUnread]}
          numberOfLines={1}
        >
          {getLastMessageText(item)}
        </Text>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#1f6fbf" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={chats}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Žádné chaty nejsou k dispozici.</Text>
        }
      />
    </View>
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
  listContent: {
    padding: 14,
  },
  chatItem: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  unreadChat: {
    backgroundColor: "#eaf2ff",
    borderLeftWidth: 5,
    borderLeftColor: "#1f6fbf",
  },
  chatTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  chatTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
    flex: 1,
    marginRight: 10,
  },
  chatTitleUnread: {
    color: "#0f3f91",
  },
  lastMessage: {
    color: "#6b7280",
    marginTop: 6,
    fontSize: 14,
  },
  lastMessageUnread: {
    color: "#1f2937",
    fontWeight: "600",
  },
  unreadBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#1f6fbf",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  emptyText: {
    textAlign: "center",
    marginTop: 30,
    color: "#6b7280",
    fontSize: 15,
  },
});
