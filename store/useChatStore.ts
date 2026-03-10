import { create } from "zustand";
import { MeetingOption } from "../types";

export interface Message {
  id: string;
  role: "agent" | "user";
  text: string;
  options?: MeetingOption[];
  toolCallLog?: string;
  isTyping?: boolean;
  isStreaming?: boolean;
}

interface ChatState {
  messages: Message[];

  addMessage: (msg: Message) => void;
  setTyping: (status: boolean) => void;
  startStreamingMessage: (id: string) => void;
  appendStreamChunk: (id: string, chunk: string) => void;
  finalizeStreamingMessage: (
    id: string,
    options?: MeetingOption[],
    toolCallLog?: string,
  ) => void;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: [],

  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),

  setTyping: (status) =>
    set((state) => ({
      messages: status
        ? [
            ...state.messages,
            { id: "typing", role: "agent", text: "...", isTyping: true },
          ]
        : state.messages.filter((m) => m.id !== "typing"),
    })),

  startStreamingMessage: (id) =>
    set((state) => ({
      messages: [
        ...state.messages,
        { id, role: "agent", text: "", isStreaming: true },
      ],
    })),

  appendStreamChunk: (id, chunk) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, text: m.text + chunk } : m,
      ),
    })),

  finalizeStreamingMessage: (id, options, toolCallLog) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, isStreaming: false, options, toolCallLog } : m,
      ),
    })),

  reset: () => set({ messages: [] }),
}));
