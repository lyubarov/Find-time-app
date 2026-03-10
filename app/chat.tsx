import { aiAgentService } from "@/services/agent";
import { useChatStore } from "@/store/useChatStore";
import { useCoordinationStore } from "@/store/useCoordinationStore";
import { MeetingOption } from "@/types";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import { Stack, useRouter } from "expo-router";
import { CheckCircle2, ChevronLeft, Send, Sparkles } from "lucide-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const QUICK_PROMPTS = [
  "Morning only",
  "Afternoon only",
  "No Friday",
  "This week",
];

export default function ChatScreen() {
  const router = useRouter();
  const flatListRef = useRef<FlatList>(null);
  const {
    currentCoordination,
    confirmTime,
    lastConstraints,
    setLastConstraints,
  } = useCoordinationStore();
  const {
    messages,
    addMessage,
    setTyping,
    startStreamingMessage,
    appendStreamChunk,
    finalizeStreamingMessage,
  } = useChatStore();

  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (messages.length === 0) {
      runInitialProposal();
    }
  }, []);

  const runInitialProposal = async () => {
    const msgId = Math.random().toString(36).slice(2);
    startStreamingMessage(msgId);

    const { options, toolCallLog } = await aiAgentService.getProposals(
      currentCoordination?.participants ?? [],
      currentCoordination?.duration ?? 30,
      (chunk) => appendStreamChunk(msgId, chunk),
    );

    finalizeStreamingMessage(msgId, options, toolCallLog);
    scrollToBottom();
  };

  const handleSendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    setInputText("");
    setIsSending(true);

    addMessage({
      id: Math.random().toString(36).slice(2),
      role: "user",
      text: trimmed,
    });
    scrollToBottom();

    const msgId = Math.random().toString(36).slice(2);
    startStreamingMessage(msgId);

    const { options, constraints, toolCallLog } =
      await aiAgentService.refineProposals(
        trimmed,
        currentCoordination?.participants ?? [],
        currentCoordination?.duration ?? 30,
        lastConstraints,
        (chunk) => appendStreamChunk(msgId, chunk),
      );

    setLastConstraints(constraints);
    finalizeStreamingMessage(msgId, options, toolCallLog);
    scrollToBottom();
    setIsSending(false);
  };

  const handleSelectTime = async (slot: MeetingOption) => {
    const { summary, toolCallLog } = await aiAgentService.getConflictSummary(
      currentCoordination?.participants ?? [],
      slot,
    );

    addMessage({
      id: Math.random().toString(36).slice(2),
      role: "agent",
      text: summary,
      toolCallLog,
    });

    confirmTime(slot, summary);
    router.push("/summary");
  };

  const scrollToBottom = () => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const hasActiveConstraints = Object.values(lastConstraints).some(
    (v) =>
      v !== undefined && v !== null && (Array.isArray(v) ? v.length > 0 : true),
  );

  const handleResetFilters = async () => {
    setLastConstraints({});
    setIsSending(true);

    addMessage({
      id: Math.random().toString(36).slice(2),
      role: "user",
      text: "Reset all filters",
    });
    scrollToBottom();

    const msgId = Math.random().toString(36).slice(2);
    startStreamingMessage(msgId);

    const { options, toolCallLog } = await aiAgentService.getProposals(
      currentCoordination?.participants ?? [],
      currentCoordination?.duration ?? 30,
      (chunk) => appendStreamChunk(msgId, chunk),
    );

    finalizeStreamingMessage(msgId, options, toolCallLog);
    scrollToBottom();
    setIsSending(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <Stack.Screen options={{ headerShown: false }} />

      <View className="px-6 py-4 bg-white border-b border-slate-200">
        <View className="flex-row items-center">
          <Pressable onPress={() => router.back()} className="mr-2">
            <ChevronLeft size={24} />
          </Pressable>
          <View className="w-8 h-8 bg-blue-600 rounded-full items-center justify-center mr-3">
            <Sparkles size={16} color="white" />
          </View>
          <View>
            <Text
              className="text-base font-bold text-slate-900"
              numberOfLines={1}
            >
              {currentCoordination?.title}
            </Text>
            <Text className="text-xs text-slate-500">
              {currentCoordination?.duration} min •{" "}
              {currentCoordination?.participants?.length} participants •{" "}
              {currentCoordination?.timezone}
            </Text>
          </View>
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
        onContentSizeChange={scrollToBottom}
        renderItem={({ item }) => {
          if (item.isTyping) {
            return (
              <View className="items-start mb-4">
                <View className="bg-white px-4 py-3 rounded-3xl border border-slate-100 shadow-sm">
                  <ActivityIndicator size="small" color="#3b82f6" />
                </View>
              </View>
            );
          }

          const isUser = item.role === "user";
          return (
            <View className={`mb-4 ${isUser ? "items-end" : "items-start"}`}>
              <View
                className={`max-w-[85%] px-4 py-3 rounded-3xl ${
                  isUser
                    ? "bg-blue-600 rounded-br-lg"
                    : "bg-white border border-slate-100 shadow-sm rounded-bl-lg"
                }`}
              >
                <Text className={isUser ? "text-white" : "text-slate-800"}>
                  {item.text}
                  {item.isStreaming && (
                    <Text className="text-blue-400"> ▌</Text>
                  )}
                </Text>
              </View>

              {item.options && item.options.length > 0 && (
                <View className="w-full mt-3">
                  {item.options.map((opt: MeetingOption, idx: number) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => handleSelectTime(opt)}
                      className="bg-white p-4 mb-2 rounded-2xl border border-blue-100 shadow-sm flex-row justify-between items-center"
                    >
                      <View className="flex-1">
                        <Text className="font-bold text-slate-900 capitalize">
                          {format(new Date(opt.start), "EEEE, d MMMM", {
                            locale: enUS,
                          })}
                        </Text>
                        <Text className="text-blue-600 font-semibold text-base mt-0.5">
                          {format(new Date(opt.start), "HH:mm")} –{" "}
                          {format(new Date(opt.end), "HH:mm")}
                        </Text>
                        <Text className="text-xs text-slate-400 mt-1">
                          ✨ {opt.reasoning}
                        </Text>
                      </View>
                      <CheckCircle2 size={24} color="#3b82f6" />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {item.options &&
                item.options.length === 0 &&
                !item.isStreaming && (
                  <View className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 mt-2 max-w-[85%]">
                    <Text className="text-amber-700 text-sm">
                      No slots available with these filters
                    </Text>
                  </View>
                )}
            </View>
          );
        }}
      />

      {!isSending && (
        <View className="px-4 py-2">
          <FlatList
            horizontal
            data={QUICK_PROMPTS}
            keyExtractor={(item) => item}
            showsHorizontalScrollIndicator={false}
            ListHeaderComponent={
              hasActiveConstraints ? (
                <TouchableOpacity
                  onPress={handleResetFilters}
                  className="bg-red-50 border border-red-200 rounded-full px-4 py-2 mr-2 flex-row items-center"
                >
                  <Text className="text-red-500 text-sm font-medium">
                    ✕ Reset filters
                  </Text>
                </TouchableOpacity>
              ) : null
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => handleSendMessage(item)}
                className="bg-white border border-slate-200 rounded-full px-4 py-2 mr-2"
              >
                <Text className="text-slate-600 text-sm">{item}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="px-4 py-3 bg-white border-t border-slate-200 flex-row items-center">
          <TextInput
            className="flex-1 bg-slate-100 px-4 py-3 rounded-full mr-2 text-slate-800"
            placeholder="Please clarify: 'Only in the morning'..."
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={() => handleSendMessage(inputText)}
            returnKeyType="send"
            editable={!isSending}
          />
          <TouchableOpacity
            onPress={() => handleSendMessage(inputText)}
            disabled={!inputText.trim() || isSending}
            className={`p-3 rounded-full ${
              inputText.trim() && !isSending ? "bg-blue-600" : "bg-slate-200"
            }`}
          >
            <Send
              size={18}
              color={inputText.trim() && !isSending ? "white" : "#94a3b8"}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
