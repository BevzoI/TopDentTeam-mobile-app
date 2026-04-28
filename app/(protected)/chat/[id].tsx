import { Audio } from "expo-av";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams } from "expo-router";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import API from "../../../src/api/api";
import { AuthContext } from "../../../src/context/AuthContext";
import { getSocket } from "../../../src/services/socket";

export default function ChatScreen() {
  const { id: chatId } = useLocalSearchParams();
  const { user } = useContext(AuthContext);

  const socket = getSocket();

  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [typingUser, setTypingUser] = useState<string | null>(null);

  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);

  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!chatId) return;

    const loadHistory = async () => {
      try {
        const res = await API.get(`/chat/${chatId}`);
        if (res.data.status === "success") {
          setMessages(res.data.data.messages || []);
          scrollToBottom();
        }
      } catch (err) {
        console.log("History load error:", err);
      }
    };

    loadHistory();
  }, [chatId]);

  useEffect(() => {
    if (!socket || !chatId || !user?.id) return;

    socket.emit("join_chat", {
      chatId,
      userId: user.id,
    });

    socket.on("receive_message", (msg) => {
      setMessages((prev) => {
        if (prev.find((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });

      scrollToBottom();

      socket.emit("message_read", {
        chatId,
        messageId: msg._id,
      });
    });

    socket.on("typing", (userId) => {
      if (userId === user?.id) return;
      setTypingUser("Píše...");
      setTimeout(() => setTypingUser(null), 2000);
    });

    socket.on("message_updated", (updatedMessage) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === updatedMessage._id ? updatedMessage : m)),
      );
    });

    socket.on("message_deleted_for_everyone", ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId
            ? {
                ...m,
                content: "",
                attachments: [],
                edited: false,
                isDeletedForEveryone: true,
              }
            : m,
        ),
      );
    });

    socket.on("message_deleted_for_me", ({ messageId, userId }) => {
      if (String(userId) !== String(user?.id)) return;

      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId
            ? {
                ...m,
                deletedForUsers: [...(m.deletedForUsers || []), userId],
              }
            : m,
        ),
      );
    });

    socket.on("message_read_update", () => {});

    return () => {
      socket.off("receive_message");
      socket.off("typing");
      socket.off("message_updated");
      socket.off("message_deleted_for_everyone");
      socket.off("message_deleted_for_me");
      socket.off("message_read_update");
    };
  }, [chatId, socket, user]);

  const scrollToBottom = () => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const sendMessage = () => {
    if (!text.trim() || !socket) return;

    if (editingMessageId) {
      socket.emit("edit_message", {
        chatId,
        messageId: editingMessageId,
        content: text.trim(),
      });

      setEditingMessageId(null);
      setText("");
      return;
    }

    socket.emit("send_message", {
      chatId,
      message: { content: text.trim() },
    });

    setText("");
    scrollToBottom();
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.7,
      });

      if (result.canceled) return;

      const asset = result.assets[0];

      const formData = new FormData();
      formData.append("files", {
        uri: asset.uri,
        name: asset.fileName || `photo_${Date.now()}.jpg`,
        type: asset.mimeType || "image/jpeg",
      } as any);

      const res = await API.post(`/chat/${chatId}/message`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data?.status === "success" && res.data?.message) {
        setMessages((prev) => {
          if (prev.find((m) => m._id === res.data.message._id)) return prev;
          return [...prev, res.data.message];
        });
        scrollToBottom();
      } else {
        Alert.alert("Chyba", "Nepodařilo se nahrát obrázek.");
      }
    } catch (err: any) {
      console.log(
        "Pick image upload error:",
        err.response?.data || err.message,
      );
      Alert.alert("Chyba", "Nepodařilo se nahrát obrázek.");
    }
  };

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Chyba", "Mikrofon není povolen.");
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );

      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.log("Start recording error", err);
      Alert.alert("Chyba", "Nepodařilo se spustit nahrávání.");
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();

      setRecording(null);
      setIsRecording(false);

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      if (!uri) return;

      const formData = new FormData();
      formData.append("files", {
        uri,
        name: `audio_${Date.now()}.m4a`,
        type: "audio/m4a",
      } as any);

      const res = await API.post(`/chat/${chatId}/message`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data?.status === "success" && res.data?.message) {
        setMessages((prev) => {
          if (prev.find((m) => m._id === res.data.message._id)) return prev;
          return [...prev, res.data.message];
        });
        scrollToBottom();
      } else {
        Alert.alert("Chyba", "Nepodařilo se uložit hlasovou zprávu.");
      }
    } catch (err: any) {
      console.log("Stop recording error", err.response?.data || err.message);
      Alert.alert("Chyba", "Nepodařilo se uložit hlasovou zprávu.");
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      await stopRecording();
    } else {
      await startRecording();
    }
  };

  const playAudio = async (uri: string) => {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
      });

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true },
      );

      sound.setOnPlaybackStatusUpdate((status) => {
        if ("didJustFinish" in status && status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch (err) {
      console.log("Play audio error", err);
    }
  };

  const handleTyping = () => {
    if (!socket) return;
    socket.emit("typing", { chatId });
  };

  const getImageUri = (item: any) => {
    if (item.image) return item.image;
    const imageAttachment = item.attachments?.find(
      (a: any) => a.type === "image",
    );
    return imageAttachment?.url || null;
  };

  const getAudioUri = (item: any) => {
    if (item.audio) return item.audio;
    const audioAttachment = item.attachments?.find(
      (a: any) => a.type === "audio",
    );
    return audioAttachment?.url || null;
  };

  const visibleMessages = useMemo(() => {
    return messages.filter((item) => {
      const deletedForUsers = item.deletedForUsers || [];
      return !deletedForUsers.some(
        (id: string) => String(id) === String(user?.id),
      );
    });
  }, [messages, user?.id]);

  const openMessageMenu = (item: any) => {
    const senderId = item.sender?._id || item.sender;
    const isMine = String(senderId) === String(user?.id);

    if (!isMine || item.isDeletedForEveryone) return;

    Alert.alert("Zpráva", "Vyberte akci", [
      {
        text: "Upravit",
        onPress: () => {
          if (item.content) {
            setEditingMessageId(item._id);
            setText(item.content);
          } else {
            Alert.alert("Info", "Lze upravit pouze textovou zprávu.");
          }
        },
      },
      {
        text: "Smazat u mě",
        onPress: () => {
          socket?.emit("delete_message", {
            chatId,
            messageId: item._id,
            mode: "me",
            userId: user?.id,
          });
        },
        style: "destructive",
      },
      {
        text: "Smazat pro všechny",
        onPress: () => {
          socket?.emit("delete_message", {
            chatId,
            messageId: item._id,
            mode: "everyone",
            userId: user?.id,
          });
        },
        style: "destructive",
      },
      {
        text: "Zrušit",
        style: "cancel",
      },
    ]);
  };

  const cancelEditing = () => {
    setEditingMessageId(null);
    setText("");
  };

  const renderItem = ({ item }: any) => {
    const senderId = item.sender?._id || item.sender;
    const isMine = String(senderId) === String(user?.id);

    const senderName = item.sender?.name || item.sender?.email || "User";
    const senderAvatar =
      item.sender?.avatar || "https://via.placeholder.com/100";

    const imageUri = getImageUri(item);
    const audioUri = getAudioUri(item);

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onLongPress={() => openMessageMenu(item)}
        style={[styles.messageRow, isMine ? styles.myRow : styles.otherRow]}
      >
        {!isMine && (
          <Image source={{ uri: senderAvatar }} style={styles.avatar} />
        )}

        <View
          style={[
            styles.messageBubble,
            isMine ? styles.myMessage : styles.otherMessage,
          ]}
        >
          {!isMine && <Text style={styles.senderName}>{senderName}</Text>}

          {item.isDeletedForEveryone ? (
            <Text style={styles.deletedText}>Tato zpráva byla smazána.</Text>
          ) : (
            <>
              {item.content ? (
                <Text
                  style={[styles.messageText, isMine && styles.myMessageText]}
                >
                  {item.content}
                </Text>
              ) : null}

              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.image} />
              ) : null}

              {audioUri ? (
                <TouchableOpacity
                  style={styles.voiceBubble}
                  onPress={() => playAudio(audioUri)}
                >
                  <Text style={styles.voiceText}>
                    ▶ Přehrát hlasovou zprávu
                  </Text>
                </TouchableOpacity>
              ) : null}
            </>
          )}

          <View style={styles.metaRow}>
            {item.edited && !item.isDeletedForEveryone ? (
              <Text style={[styles.editedText, isMine && styles.myMetaText]}>
                upraveno
              </Text>
            ) : null}

            <Text style={[styles.time, isMine && styles.myMetaText]}>
              {new Date(item.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={10}
    >
      <View style={styles.container}>
        <FlatList
          ref={flatListRef}
          data={visibleMessages}
          keyExtractor={(item, index) => item._id || index.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.messagesList}
        />

        {typingUser ? <Text style={styles.typing}>{typingUser}</Text> : null}

        {editingMessageId ? (
          <View style={styles.editBanner}>
            <Text style={styles.editBannerText}>Upravujete zprávu</Text>
            <TouchableOpacity onPress={cancelEditing}>
              <Text style={styles.editCancel}>Zrušit</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.inputContainer}>
          <TouchableOpacity style={styles.iconButton} onPress={pickImage}>
            <Text style={styles.iconText}>📎</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconButton, isRecording && styles.recordingButton]}
            onPress={toggleRecording}
          >
            <Text style={styles.iconText}>{isRecording ? "⏹" : "🎤"}</Text>
          </TouchableOpacity>

          <TextInput
            value={text}
            onChangeText={(value) => {
              setText(value);
              handleTyping();
            }}
            placeholder="Napište zprávu..."
            style={styles.input}
            multiline
          />

          <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
            <Text style={styles.sendText}>{editingMessageId ? "✓" : "➤"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#eaf2ff",
  },
  container: {
    flex: 1,
    backgroundColor: "#eaf2ff",
  },
  messagesList: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 8,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginVertical: 4,
  },
  myRow: {
    justifyContent: "flex-end",
  },
  otherRow: {
    justifyContent: "flex-start",
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    marginRight: 6,
    backgroundColor: "#d1d5db",
  },
  messageBubble: {
    maxWidth: "78%",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  myMessage: {
    backgroundColor: "#1f6fbf",
    borderBottomRightRadius: 4,
  },
  otherMessage: {
    backgroundColor: "#ffffff",
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: "#dbeafe",
  },
  senderName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1f6fbf",
    marginBottom: 4,
  },
  messageText: {
    fontSize: 15,
    color: "#111827",
    lineHeight: 20,
  },
  myMessageText: {
    color: "#ffffff",
  },
  image: {
    width: 220,
    height: 220,
    borderRadius: 12,
    marginTop: 8,
  },
  voiceBubble: {
    backgroundColor: "#2563eb",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  voiceText: {
    color: "#fff",
    fontWeight: "600",
  },
  metaRow: {
    marginTop: 6,
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 6,
  },
  time: {
    fontSize: 10,
    color: "#6b7280",
  },
  editedText: {
    fontSize: 10,
    color: "#6b7280",
  },
  myMetaText: {
    color: "#dbeafe",
  },
  deletedText: {
    fontStyle: "italic",
    color: "#6b7280",
  },
  typing: {
    paddingHorizontal: 16,
    paddingBottom: 6,
    color: "#6b7280",
    fontStyle: "italic",
  },
  editBanner: {
    backgroundColor: "#dbeafe",
    borderTopWidth: 1,
    borderTopColor: "#bfdbfe",
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  editBannerText: {
    color: "#1e3a8a",
    fontWeight: "700",
  },
  editCancel: {
    color: "#2563eb",
    fontWeight: "700",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: "#eff6ff",
    borderTopWidth: 1,
    borderTopColor: "#bfdbfe",
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 6,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#dbeafe",
  },
  recordingButton: {
    backgroundColor: "#dbeafe",
    borderColor: "#93c5fd",
  },
  iconText: {
    fontSize: 20,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 110,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#dbeafe",
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#1f6fbf",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 6,
  },
  sendText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
});
