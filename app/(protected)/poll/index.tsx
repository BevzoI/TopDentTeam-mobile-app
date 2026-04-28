import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useContext, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import API from "../../../src/api/api";
import { AuthContext } from "../../../src/context/AuthContext";

type AnswerItem = {
  userId: string;
  value: string;
};

type NamedRef = {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
};

type PollItem = {
  _id: string;
  title: string;
  description?: string;
  publish: "show" | "hide";
  visibility?: "all" | "users" | "groups";
  specificUsers?: (string | NamedRef)[];
  specificGroups?: (string | NamedRef)[];
  options?: string[];
  answers?: AnswerItem[];
};

export default function PollsScreen() {
  const router = useRouter();
  const { user } = useContext(AuthContext);

  const [polls, setPolls] = useState<PollItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, string>
  >({});

  const loadPolls = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/poll");

      if (res.data?.status === "success") {
        const items = res.data.data || [];
        setPolls(items);

        const initialSelected: Record<string, string> = {};
        items.forEach((poll: PollItem) => {
          const myAnswer =
            poll.answers?.find((a) => String(a.userId) === String(user?.id))
              ?.value || "";
          if (myAnswer) {
            initialSelected[poll._id] = myAnswer;
          }
        });
        setSelectedAnswers(initialSelected);
      } else {
        setPolls([]);
      }
    } catch (error) {
      console.log("Load polls error:", error);
      setPolls([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      void loadPolls();
    }, [loadPolls]),
  );

  const getMyAnswer = (poll: PollItem) => {
    if (!user?.id || !poll.answers) return null;
    return (
      poll.answers.find((a) => String(a.userId) === String(user.id))?.value ||
      null
    );
  };

  const selectAnswer = (pollId: string, value: string) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [pollId]: value,
    }));
  };

  const submitAnswer = async (pollId: string) => {
    const value = selectedAnswers[pollId];

    if (!value) {
      Alert.alert("Chyba", "Vyberte jednu odpověď");
      return;
    }

    try {
      const res = await API.patch(`/poll/${pollId}/answer`, { value });

      if (res.data?.status === "success") {
        setPolls((prev) =>
          prev.map((poll) => {
            if (poll._id !== pollId) return poll;

            const answers = Array.isArray(poll.answers)
              ? [...poll.answers]
              : [];
            const existingIndex = answers.findIndex(
              (a) => String(a.userId) === String(user?.id),
            );

            const updatedAnswer = {
              userId: user?.id || "",
              value,
            };

            if (existingIndex >= 0) {
              answers[existingIndex] = updatedAnswer;
            } else {
              answers.push(updatedAnswer);
            }

            return { ...poll, answers };
          }),
        );

        Alert.alert("OK", "Odpověď byla odeslána");
      } else {
        Alert.alert("Chyba", "Nepodařilo se uložit odpověď");
      }
    } catch (error) {
      console.log("Answer poll error:", error);
      Alert.alert("Chyba", "Nepodařilo se uložit odpověď");
    }
  };

  const deletePoll = async (id: string) => {
    Alert.alert("Smazat dotazník?", "Tuto akci nelze vrátit zpět.", [
      { text: "Zrušit", style: "cancel" },
      {
        text: "Smazat",
        style: "destructive",
        onPress: async () => {
          try {
            const res = await API.delete(`/poll/${id}`);
            if (res.data?.status === "success") {
              setPolls((prev) => prev.filter((poll) => poll._id !== id));
            } else {
              Alert.alert("Chyba", "Nepodařilo se smazat dotazník");
            }
          } catch (error) {
            console.log("Delete poll error:", error);
            Alert.alert("Chyba", "Nepodařilo se smazat dotazník");
          }
        },
      },
    ]);
  };

  const getVisibilityLabel = (poll: PollItem) => {
    switch (poll.visibility) {
      case "groups":
        return "Skupiny";
      case "users":
        return "Uživatelé";
      case "all":
      default:
        return "Všichni";
    }
  };

  const getVisibilityBadgeStyle = (poll: PollItem) => {
    switch (poll.visibility) {
      case "groups":
        return styles.visibilityGroups;
      case "users":
        return styles.visibilityUsers;
      case "all":
      default:
        return styles.visibilityAll;
    }
  };

  const normalizeNames = (items?: (string | NamedRef)[]) => {
    if (!Array.isArray(items)) return [];
    return items
      .map((item) => {
        if (typeof item === "string") return item;
        return item.name || item.email || item._id || item.id || "";
      })
      .filter(Boolean);
  };

  const getVisibilityDetails = (poll: PollItem) => {
    if (poll.visibility === "groups") {
      const groups = normalizeNames(poll.specificGroups);
      return groups.length ? groups.join(", ") : "Skupiny nejsou vybrány";
    }

    if (poll.visibility === "users") {
      const users = normalizeNames(poll.specificUsers);
      return users.length ? users.join(", ") : "Uživatelé nejsou vybráni";
    }

    return "Viditelné pro všechny uživatele";
  };

  const renderPoll = ({ item }: { item: PollItem }) => {
    const myAnswer = getMyAnswer(item);
    const selectedValue = selectedAnswers[item._id] || myAnswer || "";

    return (
      <View style={styles.card}>
        <Text style={styles.pollTitle}>{item.title}</Text>

        {item.description ? (
          <Text style={styles.description}>{item.description}</Text>
        ) : null}

        {user?.role === "admin" ? (
          <View style={styles.visibilityBlock}>
            <View
              style={[styles.visibilityBadge, getVisibilityBadgeStyle(item)]}
            >
              <Text style={styles.visibilityBadgeText}>
                {getVisibilityLabel(item)}
              </Text>
            </View>

            <Text style={styles.visibilityDetails}>
              {getVisibilityDetails(item)}
            </Text>
          </View>
        ) : null}

        <View style={styles.optionsWrap}>
          {(item.options || []).map((option) => {
            const active = selectedValue === option;

            return (
              <TouchableOpacity
                key={option}
                style={[
                  styles.optionButton,
                  active && styles.optionButtonActive,
                ]}
                onPress={() => {
                  if (user?.role !== "admin") {
                    selectAnswer(item._id, option);
                  }
                }}
                disabled={user?.role === "admin"}
              >
                <Text
                  style={[styles.optionText, active && styles.optionTextActive]}
                >
                  {option}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {user?.role === "admin" ? (
          <View style={styles.adminRow}>
            <TouchableOpacity
              style={styles.answersBtn}
              onPress={() =>
                router.push({
                  pathname: "/(protected)/poll/answers/[id]" as any,
                  params: { id: item._id },
                } as any)
              }
            >
              <Text style={styles.adminBtnText}>Zobrazit odpovědi</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.editBtn}
              onPress={() =>
                router.push({
                  pathname: "/(protected)/poll/edit/[id]" as any,
                  params: { id: item._id },
                } as any)
              }
            >
              <Text style={styles.adminBtnText}>Upravit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => deletePoll(item._id)}
            >
              <Text style={styles.adminBtnText}>Smazat</Text>
            </TouchableOpacity>

            <Text
              style={[
                styles.publishText,
                item.publish === "show"
                  ? styles.publishShow
                  : styles.publishHide,
              ]}
            >
              {item.publish === "show" ? "Zobrazeno" : "Skryto"}
            </Text>
          </View>
        ) : (
          <View style={styles.userActionWrap}>
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={() => submitAnswer(item._id)}
            >
              <Text style={styles.submitBtnText}>Odeslat odpověď</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.pageTitle}>Dotazníky</Text>

      <FlatList
        data={polls}
        keyExtractor={(item) => item._id}
        renderItem={renderPoll}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Žádné dotazníky nejsou k dispozici.
          </Text>
        }
      />

      {user?.role === "admin" ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push("/(protected)/poll/add" as any)}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "#f4f6f9",
  },
  container: {
    flex: 1,
    backgroundColor: "#f4f6f9",
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  emptyText: {
    textAlign: "center",
    color: "#6b7280",
    marginTop: 30,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  pollTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1f6fbf",
    marginBottom: 8,
  },
  description: {
    color: "#111827",
    marginBottom: 8,
    lineHeight: 20,
  },
  visibilityBlock: {
    marginTop: 10,
    marginBottom: 10,
  },
  visibilityBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 8,
  },
  visibilityAll: {
    backgroundColor: "#2563eb",
  },
  visibilityGroups: {
    backgroundColor: "#7c3aed",
  },
  visibilityUsers: {
    backgroundColor: "#0f766e",
  },
  visibilityBadgeText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
  },
  visibilityDetails: {
    color: "#4b5563",
    fontSize: 13,
    lineHeight: 18,
  },
  optionsWrap: {
    marginTop: 6,
    gap: 10,
  },
  optionButton: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: "#fff",
  },
  optionButtonActive: {
    backgroundColor: "#1f6fbf",
    borderColor: "#1f6fbf",
  },
  optionText: {
    color: "#111827",
    fontWeight: "600",
  },
  optionTextActive: {
    color: "#fff",
  },
  adminRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
    flexWrap: "wrap",
  },
  answersBtn: {
    backgroundColor: "#2563eb",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  editBtn: {
    backgroundColor: "#10b981",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  deleteBtn: {
    backgroundColor: "#ef4444",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  adminBtnText: {
    color: "#fff",
    fontWeight: "700",
  },
  userActionWrap: {
    marginTop: 14,
  },
  submitBtn: {
    backgroundColor: "#1f6fbf",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  submitBtnText: {
    color: "#fff",
    fontWeight: "700",
  },
  publishText: {
    fontSize: 13,
    fontWeight: "600",
  },
  publishShow: {
    color: "#16a34a",
  },
  publishHide: {
    color: "#ef4444",
  },
  fab: {
    position: "absolute",
    right: 22,
    bottom: 28,
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#1f6fbf",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  fabText: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "500",
    marginTop: -2,
  },
});
