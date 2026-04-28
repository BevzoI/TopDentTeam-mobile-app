import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";
import API from "../../../src/api/api";

export default function AddWeekendScreen() {
  const router = useRouter();

  const [dateFrom, setDateFrom] = useState<string | null>(null);
  const [dateTo, setDateTo] = useState<string | null>(null);
  const [reason, setReason] = useState<string>("vacation");
  const [note, setNote] = useState("");

  const handleDayPress = (day: any) => {
    if (!dateFrom || (dateFrom && dateTo)) {
      setDateFrom(day.dateString);
      setDateTo(null);
    } else {
      if (day.dateString < dateFrom) {
        setDateFrom(day.dateString);
      } else {
        setDateTo(day.dateString);
      }
    }
  };

  const getMarkedDates = () => {
    if (!dateFrom) return {};

    if (!dateTo) {
      return {
        [dateFrom]: {
          selected: true,
          color: "#1f6fbf",
          textColor: "#fff",
        },
      };
    }

    let dates: any = {};
    let start = new Date(dateFrom);
    let end = new Date(dateTo);

    for (
      let d = new Date(start);
      d <= end;
      d.setDate(d.getDate() + 1)
    ) {
      const date = d.toISOString().split("T")[0];

      dates[date] = {
        color: "#1f6fbf",
        textColor: "#fff",
      };
    }

    dates[dateFrom] = {
      startingDay: true,
      color: "#1f6fbf",
      textColor: "#fff",
    };

    dates[dateTo] = {
      endingDay: true,
      color: "#1f6fbf",
      textColor: "#fff",
    };

    return dates;
  };

  const save = async () => {
    if (!dateFrom || !dateTo) {
      Alert.alert("Chyba", "Vyberte datum od a do");
      return;
    }

    if (reason === "other" && !note.trim()) {
      Alert.alert("Chyba", "Vyplňte důvod");
      return;
    }

    try {
      const res = await API.post("/weekend", {
        dateFrom,
        dateTo,
        reason,
        note,
      });

      if (res.data?.status === "success") {
        Alert.alert("OK", "Žádost odeslána");
        router.back();
      } else {
        Alert.alert("Chyba", "Nepodařilo se uložit");
      }
    } catch (err: any) {
      Alert.alert(
        "Chyba",
        err.response?.data?.message || "Nepodařilo se uložit"
      );
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Nová omluvenka</Text>

      {/* 📅 CALENDAR */}
      <View style={styles.calendarWrap}>
        <Calendar
          markingType={"period"}
          markedDates={getMarkedDates()}
          onDayPress={handleDayPress}
          theme={{
            backgroundColor: "#ffffff",
            calendarBackground: "#ffffff",

            textSectionTitleColor: "#1f6fbf",

            selectedDayBackgroundColor: "#1f6fbf",
            selectedDayTextColor: "#ffffff",

            todayTextColor: "#1f6fbf",

            dayTextColor: "#111827",
            textDisabledColor: "#d1d5db",

            arrowColor: "#1f6fbf",

            monthTextColor: "#1f6fbf",
            textMonthFontWeight: "bold",
            textDayFontWeight: "600",
            textDayHeaderFontWeight: "600",
          }}
        />
      </View>

      <Text style={styles.dateText}>
        Od: {dateFrom || "-"} | Do: {dateTo || "-"}
      </Text>

      {/* 📌 REASON */}
      <Text style={styles.section}>Důvod</Text>

      <View style={styles.row}>
        {[
          { label: "Dovolená", value: "vacation" },
          { label: "Lékař", value: "doctor" },
          { label: "Sick day", value: "sick_day" },
          { label: "Jiné", value: "other" },
        ].map((item) => (
          <TouchableOpacity
            key={item.value}
            style={[
              styles.reasonBtn,
              reason === item.value && styles.reasonActive,
            ]}
            onPress={() => setReason(item.value)}
          >
            <Text
              style={[
                styles.reasonText,
                reason === item.value && styles.reasonTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 📝 NOTE */}
      {reason === "other" && (
        <>
          <Text style={styles.section}>Poznámka</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            style={styles.input}
            placeholder="Zadejte důvod..."
          />
        </>
      )}

      {/* 💾 SAVE */}
      <TouchableOpacity style={styles.saveBtn} onPress={save}>
        <Text style={styles.saveText}>Odeslat</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f6f9",
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 10,
    color: "#111827",
  },
  calendarWrap: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 10,
    marginBottom: 10,
  },
  dateText: {
    textAlign: "center",
    marginBottom: 10,
    color: "#111827",
    fontWeight: "600",
  },
  section: {
    marginTop: 10,
    marginBottom: 6,
    fontWeight: "700",
    color: "#111827",
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  reasonBtn: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  reasonActive: {
    backgroundColor: "#1f6fbf",
    borderColor: "#1f6fbf",
  },
  reasonText: {
    color: "#111827",
    fontWeight: "600",
  },
  reasonTextActive: {
    color: "#fff",
  },
  input: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  saveBtn: {
    marginTop: 20,
    backgroundColor: "#1f6fbf",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  saveText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});