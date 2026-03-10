import { useChatStore } from "@/store/useChatStore";
import { useCoordinationStore } from "@/store/useCoordinationStore";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import { Stack, useRouter } from "expo-router";
import { Calendar, CheckCircle, Home, Users } from "lucide-react-native";
import React from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SummaryScreen() {
  const router = useRouter();
  const { currentCoordination, reset } = useCoordinationStore();
  const { reset: resetChat } = useChatStore();

  const time = currentCoordination?.selectedTime;
  const conflictSummary = currentCoordination?.conflictSummary;

  if (!time) return null;

  const participants = currentCoordination?.participants ?? [];

  const participantStatus = participants.map((p) => {
    const slotStart = new Date(time.start);
    const slotEnd = new Date(time.end);
    const isFree = p.availability.some((w) => {
      const ws = new Date(w.start);
      const we = new Date(w.end);
      return ws <= slotStart && we >= slotEnd;
    });
    return { ...p, isFree };
  });

  const freeCount = participantStatus.filter((p) => p.isFree).length;

  return (
    <SafeAreaView className="flex-1 bg-white">
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView contentContainerStyle={{ padding: 24, alignItems: "center" }}>
        <View className="bg-green-100 p-5 rounded-full mb-6 mt-4">
          <CheckCircle size={56} color="#16a34a" />
        </View>

        <Text className="text-3xl font-bold text-slate-900 mb-2 text-center">
          All done!
        </Text>
        <Text className="text-slate-500 text-center mb-8 text-base">
          {currentCoordination?.title}
        </Text>

        <View className="w-full bg-slate-50 p-6 rounded-3xl mb-4">
          <View className="flex-row items-center mb-4">
            <Calendar size={20} color="#64748b" />
            <Text className="ml-3 text-base font-semibold text-slate-700 capitalize">
              {format(new Date(time.start), "EEEE, d MMMM yyyy", {
                locale: enUS,
              })}
            </Text>
          </View>

          <View className="flex-row items-center mb-4">
            <View className="w-5" />
            <Text className="ml-3 text-3xl font-bold text-blue-600">
              {format(new Date(time.start), "HH:mm")} —{" "}
              {format(new Date(time.end), "HH:mm")}
            </Text>
          </View>

          <View className="flex-row items-center">
            <Users size={20} color="#64748b" />
            <Text className="ml-3 text-slate-600">
              {currentCoordination?.duration} min •{" "}
              {currentCoordination?.timezone}
            </Text>
          </View>
        </View>

        {conflictSummary && (
          <View className="w-full bg-blue-50 border border-blue-100 p-4 rounded-2xl mb-4">
            <Text className="text-xs text-blue-400 font-mono mb-1">
              summarizeConflicts result
            </Text>
            <Text className="text-blue-800 text-sm">{conflictSummary}</Text>
          </View>
        )}

        <View className="w-full mb-6">
          <Text className="text-slate-500 font-medium mb-3">
            Status of participants ({freeCount}/{participants.length} avalable):
          </Text>
          {participantStatus.map((p) => (
            <View
              key={p.id}
              className={`flex-row items-center p-4 mb-2 rounded-2xl ${
                p.isFree
                  ? "bg-green-50 border border-green-100"
                  : "bg-red-50 border border-red-100"
              }`}
            >
              <View
                className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${
                  p.isFree ? "bg-green-500" : "bg-red-400"
                }`}
              >
                <Text className="text-white text-xs font-bold">
                  {p.name[0]}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="font-semibold text-slate-800">{p.name}</Text>
                <Text
                  className={`text-xs ${p.isFree ? "text-green-600" : "text-red-500"}`}
                >
                  {p.role} • {p.isFree ? "Available" : "Unavailable"}
                </Text>
              </View>
            </View>
          ))}
        </View>

        <TouchableOpacity
          onPress={() => {
            reset();
            resetChat();
            router.replace("/create");
          }}
          className="bg-slate-900 w-full p-5 rounded-3xl flex-row justify-center items-center"
        >
          <Home size={20} color="white" />
          <Text className="text-white text-lg font-bold ml-2">
            Back to home
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
