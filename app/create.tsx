import { useChatStore } from "@/store/useChatStore";
import { useCoordinationStore } from "@/store/useCoordinationStore";
import { useRouter } from "expo-router";
import { ArrowRight, Globe } from "lucide-react-native";
import React, { useState } from "react";
import { Alert, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const MOCK_CONTACTS = [
  { id: "1", name: "Alex", role: "Dev", availability: [] },
  { id: "2", name: "Marina", role: "Designer", availability: [] },
  { id: "3", name: "Ivan", role: "PM", availability: [] },
  { id: "4", name: "Sophia", role: "QA", availability: [] },
];

const TIMEZONES = [
  { label: "Kyiv (UTC+2)", value: "Europe/Kyiv" },
  { label: "Warsaw (UTC+1)", value: "Europe/Warsaw" },
  { label: "London (UTC+0)", value: "Europe/London" },
  { label: "New York (UTC-5)", value: "America/New_York" },
];

export default function CreateScreen() {
  const router = useRouter();
  const { setBaseInfo, addParticipant, currentCoordination } =
    useCoordinationStore();
  const { reset: resetChat } = useChatStore();

  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState<15 | 30 | 60>(30);
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone ?? "Europe/Kyiv",
  );
  const [showTZ, setShowTZ] = useState(false);

  const handleNext = () => {
    if (!title.trim()) return Alert.alert("Error", "Enter a name of the event");
    if (!currentCoordination?.participants?.length)
      return alert("Please add at least one participant");

    setBaseInfo(title.trim(), duration, timezone);
    resetChat();
    router.push("/availability");
  };

  const currentTZLabel =
    TIMEZONES.find((t) => t.value === timezone)?.label ?? timezone;

  return (
    <SafeAreaView className="flex-1 bg-white p-[16px]">
      <Text className="text-3xl font-bold mb-8 text-slate-900">
        New meeting
      </Text>
      <View className="mb-6">
        <Text className="text-slate-500 mb-2 font-medium">Name of event</Text>
        <TextInput
          className="bg-slate-100 p-4 rounded-2xl text-lg"
          placeholder="Example: Code Review"
          value={title}
          onChangeText={setTitle}
        />
      </View>

      <Text className="text-slate-500 mb-2 font-medium">Duration</Text>
      <View className="flex-row justify-between mb-6">
        {([15, 30, 60] as const).map((d) => (
          <TouchableOpacity
            key={d}
            onPress={() => setDuration(d)}
            className={`flex-1 m-1 p-4 rounded-2xl items-center ${
              duration === d ? "bg-blue-500" : "bg-slate-100"
            }`}
          >
            <Text
              className={
                duration === d ? "text-white font-bold" : "text-slate-600"
              }
            >
              {d} min
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text className="text-slate-500 mb-2 font-medium">Timezone</Text>
      <TouchableOpacity
        onPress={() => setShowTZ(!showTZ)}
        className="bg-slate-100 p-4 rounded-2xl flex-row items-center mb-2"
      >
        <Globe size={18} color="#64748b" />
        <Text className="ml-2 text-slate-700 flex-1">{currentTZLabel}</Text>
        <Text className="text-slate-400">{showTZ ? "▲" : "▼"}</Text>
      </TouchableOpacity>

      {showTZ && (
        <View className="bg-white border border-slate-200 rounded-2xl mb-4 overflow-hidden">
          {TIMEZONES.map((tz) => (
            <TouchableOpacity
              key={tz.value}
              onPress={() => {
                setTimezone(tz.value);
                setShowTZ(false);
              }}
              className={`p-4 border-b border-slate-100 ${timezone === tz.value ? "bg-blue-50" : ""}`}
            >
              <Text
                className={
                  timezone === tz.value
                    ? "text-blue-600 font-semibold"
                    : "text-slate-700"
                }
              >
                {tz.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text className="text-slate-500 mb-2 font-medium mt-2">Participants</Text>
      {MOCK_CONTACTS.map((item) => {
        const isSelected = currentCoordination?.participants?.some(
          (p) => p.id === item.id,
        );
        return (
          <TouchableOpacity
            key={item.id}
            onPress={() => addParticipant(item)}
            className={`flex-row items-center p-4 mb-2 rounded-2xl ${
              isSelected ? "bg-blue-50 border border-blue-200" : "bg-slate-50"
            }`}
          >
            <View
              className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${isSelected ? "bg-blue-500" : "bg-slate-200"}`}
            >
              <Text
                className={`text-xs font-bold ${isSelected ? "text-white" : "text-slate-500"}`}
              >
                {item.name[0]}
              </Text>
            </View>
            <View>
              <Text
                className={`text-base font-medium ${isSelected ? "text-blue-700" : "text-slate-700"}`}
              >
                {item.name}
              </Text>
              <Text className="text-xs text-slate-400">{item.role}</Text>
            </View>
            {isSelected && (
              <View className="ml-auto bg-blue-500 rounded-full px-2 py-0.5">
                <Text className="text-white text-xs">✓</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        onPress={handleNext}
        className="bg-slate-900 p-5 rounded-3xl flex-row justify-center items-center mt-6 mb-8"
      >
        <Text className="text-white text-lg font-bold mr-2">Next</Text>
        <ArrowRight size={20} color="white" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}
