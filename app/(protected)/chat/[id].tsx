import { useLocalSearchParams } from "expo-router";
import { useContext, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Image,
} from "react-native";
import { AuthContext } from "../../../src/context/AuthContext";
import { getSocket } from "../../../src/services/socket";
import API from "../../../src/api/api";
import * as ImagePicker from "expo-image-picker";
import { Audio } from "expo-av";

export default function ChatScreen() {
  const { id: chatId } = useLocalSearchParams();
  const { user } = useContext(AuthContext);

  const socket = getSocket();

  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [typingUser, setTypingUser] = useState<string | null>(null);

  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const flatListRef = useRef<FlatList>(null);

  /* ================= LOAD HISTORY ================= */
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

  /* ================= SOCKET ================= */
  useEffect(() => {
    if (!socket || !chatId) return;

    socket.emit("join_chat", { chatId });

    socket.on("receive_message", (msg) => {
      setMessages((prev) => {
        // dedup
        if (prev.find((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });

      scrollToBottom();

      // read receipt
      socket.emit("message_read", {
        chatId,
        messageId: msg._id,
      });
    });

    socket.on("typing", (userId) => {
      if (userId === user?.id) return;
      setTypingUser("Typing...");
      setTimeout(() => setTypingUser(null), 2000);
    });

    return () => {
      socket.off("receive_message");
      socket.off("typing");
    };
  }, [chatId, socket]);

  const scrollToBottom = () => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  /* ================= TEXT ================= */
  const sendMessage = () => {
    if (!text.trim() || !socket) return;

    socket.emit("send_message", {
      chatId,
      message: { content: text },
    });

    setText("");
  };

  /* ================= IMAGE ================= */
  const pickImage = async () => {
    if (!socket) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (!result.canceled) {
      socket.emit("send_message", {
        chatId,
        message: { image: result.assets[0].uri },
      });
    }
  };

  /* ================= VOICE ================= */
  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) return;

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
    }
  };

  const stopRecording = async () => {
    if (!recording || !socket) return;

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();

      setRecording(null);
      setIsRecording(false);

      if (!uri) return;

      socket.emit("send_message", {
        chatId,
        message: { audio: uri },
      });
    } catch (err) {
      console.log("Stop recording error", err);
    }
  };

  const playAudio = async (uri: string) => {
    const { sound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true },
    );
  };

  const handleTyping = () => {
    if (!socket) return;
    socket.emit("typing", { chatId });
  };

  /* ================= RENDER ================= */
  const renderItem = ({ item }: any) => {
    const isMine = item.sender?._id === user?.id;

    return (
      <View
        style={[
          styles.messageContainer,
          isMine ? styles.myMessage : styles.otherMessage,
        ]}
      >
        {item.content && <Text style={styles.messageText}>{item.content}</Text>}

        {item.image && (
          <Image source={{ uri: item.image }} style={styles.image} />
        )}

        {item.audio && (
          <TouchableOpacity
            style={styles.voiceBubble}
            onPress={() => playAudio(item.audio)}
          >
            <Text style={{ color: "white" }}>▶ Voice</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.time}>
          {new Date(item.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.container}>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 10 }}
        />

        {typingUser && <Text style={styles.typing}>{typingUser}</Text>}

        <View style={styles.inputContainer}>
          <TouchableOpacity onPress={pickImage}>
            <Text style={styles.attach}>📎</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPressIn={startRecording}
            onPressOut={stopRecording}
          >
            <Text style={{ fontSize: 22 }}>{isRecording ? "🔴" : "🎤"}</Text>
          </TouchableOpacity>

          <TextInput
            value={text}
            onChangeText={(value) => {
              setText(value);
              handleTyping();
            }}
            placeholder="Type a message..."
            style={styles.input}
          />

          <TouchableOpacity onPress={sendMessage}>
            <Text style={styles.send}>Send</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f2f2f2" },
  messageContainer: {
    maxWidth: "75%",
    padding: 12,
    borderRadius: 18,
    marginVertical: 5,
  },
  myMessage: {
    alignSelf: "flex-end",
    backgroundColor: "#3b82f6",
  },
  otherMessage: {
    alignSelf: "flex-start",
    backgroundColor: "#e5e5ea",
  },
  messageText: { color: "#000" },
  image: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginTop: 5,
  },
  voiceBubble: {
    backgroundColor: "#10b981",
    padding: 10,
    borderRadius: 15,
    marginTop: 5,
  },
  time: {
    fontSize: 10,
    marginTop: 4,
    opacity: 0.6,
    alignSelf: "flex-end",
  },
  inputContainer: {
    flexDirection: "row",
    padding: 10,
    borderTopWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
    alignItems: "center",
  },
  input: {
    flex: 1,
    backgroundColor: "#f0f0f0",
    borderRadius: 20,
    paddingHorizontal: 15,
    marginHorizontal: 8,
  },
  send: { color: "#3b82f6", fontWeight: "bold" },
  attach: { fontSize: 22 },
  typing: {
    marginLeft: 15,
    marginBottom: 5,
    fontStyle: "italic",
    color: "gray",
  },
});
