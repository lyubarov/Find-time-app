import { useCoordinationStore } from "@/store/useCoordinationStore";
import { TimeWindow } from "@/types";
import { addDays, format, setHours, setMinutes } from "date-fns";
import { enUS } from "date-fns/locale";
import { Stack, useRouter } from "expo-router";
import { ArrowRight, ChevronLeft } from "lucide-react-native";
import React, { useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const TIME_BLOCKS = [
  {
    label: "9–12",
    startH: 9,
    endH: 12,
    color: "bg-amber-100",
    activeColor: "bg-amber-400",
  },
  {
    label: "12–15",
    startH: 12,
    endH: 15,
    color: "bg-sky-100",
    activeColor: "bg-sky-400",
  },
  {
    label: "15–18",
    startH: 15,
    endH: 18,
    color: "bg-violet-100",
    activeColor: "bg-violet-400",
  },
  {
    label: "18–21",
    startH: 18,
    endH: 21,
    color: "bg-rose-100",
    activeColor: "bg-rose-400",
  },
];

function getNextDays(count = 5): Date[] {
  const days: Date[] = [];
  let current = new Date();
  while (days.length < count) {
    current = addDays(current, 1);
    const dow = current.getDay();
    if (dow !== 0 && dow !== 6) days.push(new Date(current));
  }
  return days;
}

type SlotKey = string;

export default function AvailabilityScreen() {
  const router = useRouter();
  const { currentCoordination, updateParticipantAvailability } =
    useCoordinationStore();

  const participants = currentCoordination?.participants ?? [];
  const days = getNextDays(5);

  const [activeParticipantIdx, setActiveParticipantIdx] = useState(0);

  const [selected, setSelected] = useState<Record<string, Set<SlotKey>>>(() => {
    const init: Record<string, Set<SlotKey>> = {};
    for (const p of participants) init[p.id] = new Set();
    return init;
  });

  const activeParticipant = participants[activeParticipantIdx];

  const toggleSlot = (key: SlotKey) => {
    setSelected((prev) => {
      const next = new Set(prev[activeParticipant.id]);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return { ...prev, [activeParticipant.id]: next };
    });
  };

  const slotKey = (pId: string, day: Date, block: (typeof TIME_BLOCKS)[0]) =>
    `${pId}-${day.toISOString().slice(0, 10)}-${block.label}`;

  const isSelected = (day: Date, block: (typeof TIME_BLOCKS)[0]) =>
    selected[activeParticipant?.id]?.has(
      slotKey(activeParticipant.id, day, block),
    );

  const handleFinish = () => {
    for (const p of participants) {
      const windows: TimeWindow[] = [];
      for (const day of days) {
        for (const block of TIME_BLOCKS) {
          if (selected[p.id]?.has(slotKey(p.id, day, block))) {
            const start = setMinutes(setHours(new Date(day), block.startH), 0);
            const end = setMinutes(setHours(new Date(day), block.endH), 0);
            windows.push({
              start: start.toISOString(),
              end: end.toISOString(),
            });
          }
        }
      }
      updateParticipantAvailability(p.id, windows);
    }
    router.push("/chat");
  };

  const totalSelected = Object.values(selected).reduce(
    (acc, s) => acc + s.size,
    0,
  );

  if (!activeParticipant) return null;

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <View className="px-6 pt-4 pb-3 bg-white border-b border-slate-200">
        <View className="flex-row items-center gap-2">
          <TouchableOpacity onPress={() => router.back()}>
            <ChevronLeft size={24} />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-slate-900">
            Availability of participants
          </Text>
        </View>
        <Text className="text-slate-500 text-sm mt-0.5 ml-9">
          Select free windows for each participant
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="bg-white border-b border-slate-100"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 10,
          gap: 8,
        }}
      >
        {participants.map((p, idx) => {
          const count = selected[p.id]?.size ?? 0;
          const isActive = idx === activeParticipantIdx;
          return (
            <TouchableOpacity
              key={p.id}
              onPress={() => setActiveParticipantIdx(idx)}
              className={`px-4 py-2 rounded-full flex-row items-center h-10 ${
                isActive ? "bg-blue-600" : "bg-slate-100"
              }`}
            >
              <Text
                className={`font-semibold ${isActive ? "text-white" : "text-slate-600"}`}
              >
                {p.name}
              </Text>
              {count > 0 && (
                <View
                  className={`ml-2 rounded-full w-5 h-5 items-center justify-center ${isActive ? "bg-white/30" : "bg-blue-100"}`}
                >
                  <Text
                    className={`text-xs font-bold ${isActive ? "text-white" : "text-blue-600"}`}
                  >
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {days.map((day) => (
          <View key={day.toISOString()} className="mb-4">
            <Text className="text-slate-600 font-semibold mb-2 capitalize">
              {format(day, "EEEE, d MMM", { locale: enUS })}
            </Text>
            <View className="flex-row gap-2">
              {TIME_BLOCKS.map((block) => {
                const active = isSelected(day, block);
                return (
                  <TouchableOpacity
                    key={block.label}
                    onPress={() =>
                      toggleSlot(slotKey(activeParticipant.id, day, block))
                    }
                    className={`flex-1 py-3 rounded-xl items-center border-2 ${
                      active
                        ? `${block.activeColor} border-transparent`
                        : `${block.color} border-transparent`
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${active ? "text-white" : "text-slate-500"}`}
                    >
                      {block.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}

        <TouchableOpacity
          onPress={() => {
            const allKeys = new Set<SlotKey>();
            for (const day of days) {
              for (const block of TIME_BLOCKS.slice(0, 3)) {
                allKeys.add(slotKey(activeParticipant.id, day, block));
              }
            }
            setSelected((prev) => ({
              ...prev,
              [activeParticipant.id]: allKeys,
            }));
          }}
          className="bg-slate-100 p-3 rounded-2xl items-center mb-2"
        >
          <Text className="text-slate-600 font-medium">
            Fill in 9–18 for all days
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() =>
            setSelected((prev) => ({
              ...prev,
              [activeParticipant.id]: new Set(),
            }))
          }
          className="bg-slate-50 p-3 rounded-2xl items-center mb-6"
        >
          <Text className="text-slate-400">Clear</Text>
        </TouchableOpacity>
      </ScrollView>

      <View className="p-4 bg-white border-t border-slate-200">
        <TouchableOpacity
          onPress={handleFinish}
          className="bg-slate-900 p-5 rounded-3xl flex-row justify-center items-center"
        >
          <Text className="text-white text-lg font-bold mr-2">
            To AI Planner
            {totalSelected > 0 ? ` (${totalSelected} slots)` : ""}
          </Text>
          <ArrowRight size={20} color="white" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
