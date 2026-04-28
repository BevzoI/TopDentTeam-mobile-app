import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import API from "../../../../src/api/api";

type AnswerUser = {
  _id: string;
  name?: string;
  email?: string;
};

type Answer = {
  userId: AnswerUser | string;
  value: string;
  answeredAt?: string;
};

type PollData = {
  _id: string;
  title: string;
  description?: string;
  options?: string[];
  answers?: Answer[];
};

export default function PollAnswersScreen() {
  const { id } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [poll, setPoll] = useState<PollData | null>(null);

  useEffect(() => {
    const loadPoll = async () => {
      try {
        const res = await API.get(`/poll/${id}`);
        if (res.data?.status === "success") {
          setPoll(res.data.data);
        }
      } catch (error) {
        console.log("Load poll answers error:", error);
      } finally {
        setLoading(false);
      }
    };

    void loadPoll();
  }, [id]);

  const grouped = useMemo(() => {
    const result: Record<string, Answer[]> = {};

    for (const option of poll?.options || []) {
      result[option] = [];
    }

    for (const answer of poll?.answers || []) {
      if (!result[answer.value]) {
        result[answer.value] = [];
      }
      result[answer.value].push(answer);
    }

    return result;
  }, [poll]);

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!poll) {
    return (
      <View style={styles.loader}>
        <Text>Dotazník nebyl nalezen.</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={poll.options || []}
      keyExtractor={(item) => item}
      ListHeaderComponent={
        <View style={styles.headerCard}>
          <Text style={styles.title}>{poll.title}</Text>
          {poll.description ? (
            <Text style={styles.description}>{poll.description}</Text>
          ) : null}
        </View>
      }
      renderItem={({ item }) => {
        const answers = grouped[item] || [];

        return (
          <View style={styles.sectionCard}>
            <Text style={styles.optionTitle}>
              {item} ({answers.length})
            </Text>

            {answers.length === 0 ? (
              <Text style={styles.emptyText}>Nikdo zatím neodpověděl</Text>
            ) : (
              answers.map((answer, index) => {
                const answeredUser: AnswerUser | null =
                  typeof answer.userId === "string" ? null : answer.userId;

                return (
                  <View key={`${item}-${index}`} style={styles.answerRow}>
                    <Text style={styles.answerName}>
                      {answeredUser?.name || answeredUser?.email || "Uživatel"}
                    </Text>
                    <Text style={styles.answerDate}>
                      {answer.answeredAt
                        ? new Date(answer.answeredAt).toLocaleString("cs-CZ")
                        : ""}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        );
      }}
    />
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
    paddingBottom: 40,
  },
  headerCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  description: {
    marginTop: 8,
    color: "#4b5563",
    lineHeight: 20,
  },
  sectionCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1f6fbf",
    marginBottom: 10,
  },
  emptyText: {
    color: "#6b7280",
  },
  answerRow: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#eef2f7",
  },
  answerName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },
  answerDate: {
    marginTop: 4,
    fontSize: 12,
    color: "#6b7280",
  },
});