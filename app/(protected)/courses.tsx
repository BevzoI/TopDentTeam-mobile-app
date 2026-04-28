import { useContext, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import API from "../../src/api/api";
import { AuthContext } from "../../src/context/AuthContext";

interface AnswerItem {
  userId: string;
  value: "yes" | "no";
  answeredAt?: string;
}

interface NamedRef {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
}

interface CourseItem {
  _id: string;
  title: string;
  description?: string;
  location?: string;
  dateTime: string;
  publish: "show" | "hide";
  visibility?: "all" | "users" | "groups";
  specificUsers?: (string | NamedRef)[];
  specificGroups?: (string | NamedRef)[];
  answers?: AnswerItem[];
}

export default function CoursesScreen() {
  const router = useRouter();
  const { user } = useContext(AuthContext);

  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      const res = await API.get("/courses");
      console.log("COURSES RESPONSE:", res.data);

      if (res.data?.status === "success") {
        setCourses(res.data.data || []);
      } else {
        setCourses([]);
      }
    } catch (error) {
      console.log("Load courses error:", error);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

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

  const getMyAnswer = (course: CourseItem) => {
    if (!user?.id || !course.answers) return null;

    return course.answers.find(
      (a) => String(a.userId) === String(user.id)
    )?.value;
  };

  const answerCourse = async (courseId: string, value: "yes" | "no") => {
    try {
      const res = await API.patch(`/courses/${courseId}/answer`, { value });

      if (res.data?.status === "success") {
        setCourses((prev) =>
          prev.map((course) => {
            if (course._id !== courseId) return course;

            const answers = Array.isArray(course.answers) ? [...course.answers] : [];
            const existingIndex = answers.findIndex(
              (a) => String(a.userId) === String(user?.id)
            );

            const updatedAnswer = {
              userId: user?.id || "",
              value,
              answeredAt: new Date().toISOString(),
            };

            if (existingIndex >= 0) {
              answers[existingIndex] = updatedAnswer;
            } else {
              answers.push(updatedAnswer);
            }

            return {
              ...course,
              answers,
            };
          })
        );
      } else {
        Alert.alert("Chyba", "Nepodařilo se uložit odpověď");
      }
    } catch (error) {
      console.log("Answer course error:", error);
      Alert.alert("Chyba", "Nepodařilo se uložit odpověď");
    }
  };

  const deleteCourse = async (id: string) => {
    Alert.alert("Smazat kurz?", "Tuto akci nelze vrátit zpět.", [
      { text: "Zrušit", style: "cancel" },
      {
        text: "Smazat",
        style: "destructive",
        onPress: async () => {
          try {
            const res = await API.delete(`/courses/${id}`);

            if (res.data?.status === "success") {
              setCourses((prev) => prev.filter((course) => course._id !== id));
            } else {
              Alert.alert("Chyba", "Nepodařilo se smazat kurz");
            }
          } catch (error) {
            console.log("Delete course error:", error);
            Alert.alert("Chyba", "Nepodařilo se smazat kurz");
          }
        },
      },
    ]);
  };

  const getVisibilityLabel = (course: CourseItem) => {
    switch (course.visibility) {
      case "groups":
        return "Skupiny";
      case "users":
        return "Uživatelé";
      case "all":
      default:
        return "Všichni";
    }
  };

  const getVisibilityBadgeStyle = (course: CourseItem) => {
    switch (course.visibility) {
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

  const getVisibilityDetails = (course: CourseItem) => {
    if (course.visibility === "groups") {
      const groups = normalizeNames(course.specificGroups);
      if (groups.length === 0) return "Skupiny nejsou vybrány";
      return groups.join(", ");
    }

    if (course.visibility === "users") {
      const users = normalizeNames(course.specificUsers);
      if (users.length === 0) return "Uživatelé nejsou vybráni";
      return users.join(", ");
    }

    return "Viditelné pro všechny uživatele";
  };

  const renderCourse = ({ item }: { item: CourseItem }) => {
    const myAnswer = getMyAnswer(item);

    return (
      <View style={styles.card}>
        {user?.role === "admin" ? (
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/(protected)/courses/choice/[id]",
                params: { id: item._id },
              })
            }
          >
            <Text style={styles.courseTitle}>{item.title}</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.courseTitle}>{item.title}</Text>
        )}

        {item.description ? (
          <Text style={styles.description}>{item.description}</Text>
        ) : null}

        {item.location ? (
          <Text style={styles.meta}>📍 {item.location}</Text>
        ) : null}

        <Text style={styles.meta}>🕒 {formatDateTime(item.dateTime)}</Text>

        {user?.role === "admin" ? (
          <View style={styles.visibilityBlock}>
            <View style={[styles.visibilityBadge, getVisibilityBadgeStyle(item)]}>
              <Text style={styles.visibilityBadgeText}>
                {getVisibilityLabel(item)}
              </Text>
            </View>

            <Text style={styles.visibilityDetails}>
              {getVisibilityDetails(item)}
            </Text>
          </View>
        ) : null}

        <View style={styles.answerRow}>
          <TouchableOpacity
            style={[
              styles.answerBtn,
              styles.yesBtn,
              myAnswer === "yes" && styles.answerBtnActive,
            ]}
            onPress={() => answerCourse(item._id, "yes")}
          >
            <Text
              style={[
                styles.yesText,
                myAnswer === "yes" && styles.answerTextActiveWhite,
              ]}
            >
              Zúčastním se
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.answerBtn,
              styles.noBtn,
              myAnswer === "no" && styles.answerBtnRedActive,
            ]}
            onPress={() => answerCourse(item._id, "no")}
          >
            <Text
              style={[
                styles.noText,
                myAnswer === "no" && styles.answerTextActiveWhite,
              ]}
            >
              Nezúčastním se
            </Text>
          </TouchableOpacity>
        </View>

        {user?.role === "admin" ? (
          <View style={styles.adminRow}>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() =>
                router.push({
                  pathname: "/(protected)/courses/edit/[id]",
                  params: { id: item._id },
                })
              }
            >
              <Text style={styles.adminBtnText}>Upravit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => deleteCourse(item._id)}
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
        ) : null}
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
      <Text style={styles.pageTitle}>Kurzy</Text>

      <FlatList
        data={courses}
        keyExtractor={(item) => item._id}
        renderItem={renderCourse}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Žádné kurzy nejsou k dispozici.</Text>
        }
      />

      {user?.role === "admin" ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push("/(protected)/courses/add" as any)}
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
  courseTitle: {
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
  meta: {
    color: "#6b7280",
    marginBottom: 6,
    fontSize: 14,
  },
  visibilityBlock: {
    marginTop: 10,
    marginBottom: 6,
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
  answerRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    marginBottom: 12,
    flexWrap: "wrap",
  },
  answerBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  yesBtn: {
    borderColor: "#22c55e",
    backgroundColor: "#fff",
  },
  noBtn: {
    borderColor: "#ef4444",
    backgroundColor: "#fff",
  },
  yesText: {
    color: "#16a34a",
    fontWeight: "600",
  },
  noText: {
    color: "#ef4444",
    fontWeight: "600",
  },
  answerBtnActive: {
    backgroundColor: "#22c55e",
  },
  answerBtnRedActive: {
    backgroundColor: "#ef4444",
  },
  answerTextActiveWhite: {
    color: "#fff",
  },
  adminRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
    flexWrap: "wrap",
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