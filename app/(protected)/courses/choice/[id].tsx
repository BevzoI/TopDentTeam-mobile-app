import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    StyleSheet,
    Text,
    View,
} from "react-native";
import API from "../../../../src/api/api";

interface UserItem {
  _id: string;
  name?: string;
  email?: string;
  avatar?: string;
}

interface AnswerItem {
  userId: string;
  value: "yes" | "no";
  answeredAt?: string;
}

interface CourseData {
  _id: string;
  title: string;
  description?: string;
  location?: string;
  dateTime: string;
  users?: string[];
  answers: AnswerItem[];
}

export default function CourseChoiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [courseData, setCourseData] = useState<CourseData | null>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [courseRes, usersRes] = await Promise.all([
        API.get(`/courses/${id}`),
        API.get("/users"),
      ]);

      if (courseRes.data?.status === "success" && usersRes.data?.users) {
        const course = courseRes.data.data;
        const allUsers = usersRes.data.users;

        const visibleUsers =
          course.users?.length > 0
            ? allUsers.filter((u: UserItem) => course.users.includes(u._id))
            : allUsers;

        setCourseData(course);
        setUsers(visibleUsers);
      }
    } catch (error) {
      console.log("Load course choice error:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    void loadData();
  }, [id, loadData]);

  const formatDateTime = (date: string) => {
    try {
      return new Date(date).toLocaleString("cs-CZ", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return date;
    }
  };

  const getAnswer = (userId: string) => {
    if (!courseData) return null;
    return courseData.answers?.find((a) => String(a.userId) === String(userId));
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!courseData) {
    return (
      <View style={styles.loader}>
        <Text>Kurz nebyl nalezen.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.pageTitle}>Odpovědi na kurz</Text>

      <View style={styles.headerCard}>
        <Text style={styles.courseTitle}>{courseData.title}</Text>

        {courseData.description ? (
          <Text style={styles.description}>{courseData.description}</Text>
        ) : null}

        {courseData.location ? (
          <Text style={styles.meta}>📍 {courseData.location}</Text>
        ) : null}

        <Text style={styles.meta}>
          🕒 {formatDateTime(courseData.dateTime)}
        </Text>
      </View>

      <FlatList
        data={users}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const answer = getAnswer(item._id);

          return (
            <View style={styles.userRow}>
              <Image
                source={{
                  uri: item.avatar || "https://via.placeholder.com/80",
                }}
                style={styles.avatar}
              />

              <View style={styles.userInfo}>
                <Text style={styles.userName}>{item.name || item.email}</Text>

                {answer?.answeredAt ? (
                  <Text style={styles.answerTime}>
                    {new Date(answer.answeredAt).toLocaleString("cs-CZ")}
                  </Text>
                ) : null}
              </View>

              {!answer ? (
                <View style={[styles.tag, styles.tagViolet]}>
                  <Text style={styles.tagText}>Bez odpovědi</Text>
                </View>
              ) : answer.value === "yes" ? (
                <View style={[styles.tag, styles.tagGreen]}>
                  <Text style={styles.tagText}>Zúčastním se</Text>
                </View>
              ) : (
                <View style={[styles.tag, styles.tagRed]}>
                  <Text style={styles.tagText}>Nezúčastním se</Text>
                </View>
              )}
            </View>
          );
        }}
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
  pageTitle: {
    fontSize: 22,
    fontWeight: "700",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    color: "#111827",
  },
  headerCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  courseTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 10,
    color: "#111827",
  },
  description: {
    marginBottom: 10,
    color: "#374151",
  },
  meta: {
    color: "#6b7280",
    marginBottom: 6,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  userRow: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontWeight: "700",
    color: "#111827",
  },
  answerTime: {
    marginTop: 4,
    color: "#6b7280",
    fontSize: 12,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  tagGreen: {
    backgroundColor: "#16a34a",
  },
  tagRed: {
    backgroundColor: "#ef4444",
  },
  tagViolet: {
    backgroundColor: "#8b5cf6",
  },
  tagText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 12,
  },
});
