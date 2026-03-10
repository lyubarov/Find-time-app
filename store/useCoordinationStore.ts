import { create } from "zustand";
import {
  AgentConstraints,
  Coordination,
  MeetingDuration,
  MeetingOption,
  Participant,
  TimeWindow,
} from "../types";

interface CoordinationState {
  currentCoordination: Partial<Coordination> | null;
  history: Coordination[];
  lastConstraints: AgentConstraints;

  setBaseInfo: (
    title: string,
    duration: MeetingDuration,
    timezone: string,
  ) => void;
  addParticipant: (participant: Participant) => void;
  updateParticipantAvailability: (
    participantId: string,
    windows: TimeWindow[],
  ) => void;
  confirmTime: (timeSlot: MeetingOption, conflictSummary?: string) => void;
  setLastConstraints: (c: AgentConstraints) => void;
  reset: () => void;
}

const INITIAL: Partial<Coordination> = {
  participants: [],
  status: "pending",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
};

export const useCoordinationStore = create<CoordinationState>((set, get) => ({
  currentCoordination: { ...INITIAL },
  history: [],
  lastConstraints: {},

  setBaseInfo: (title, duration, timezone) =>
    set((state) => ({
      currentCoordination: {
        ...state.currentCoordination,
        id:
          state.currentCoordination?.id ?? Math.random().toString(36).slice(2),
        title,
        duration,
        timezone,
        createdAt:
          state.currentCoordination?.createdAt ?? new Date().toISOString(),
      },
    })),

  addParticipant: (participant) =>
    set((state) => {
      const existing = state.currentCoordination?.participants ?? [];
      const alreadyIn = existing.some((p) => p.id === participant.id);
      return {
        currentCoordination: {
          ...state.currentCoordination,
          participants: alreadyIn
            ? existing.filter((p) => p.id !== participant.id)
            : [...existing, participant],
        },
      };
    }),

  updateParticipantAvailability: (participantId, windows) =>
    set((state) => ({
      currentCoordination: {
        ...state.currentCoordination,
        participants: (state.currentCoordination?.participants ?? []).map(
          (p) => (p.id === participantId ? { ...p, availability: windows } : p),
        ),
      },
    })),

  confirmTime: (timeSlot, conflictSummary) =>
    set((state) => {
      const confirmed = {
        ...state.currentCoordination,
        status: "confirmed" as const,
        selectedTime: timeSlot,
        conflictSummary,
      } as Coordination;
      return {
        currentCoordination: confirmed,
        history: [confirmed, ...get().history].slice(0, 20),
      };
    }),

  setLastConstraints: (c) => set({ lastConstraints: c }),

  reset: () =>
    set({ currentCoordination: { ...INITIAL }, lastConstraints: {} }),
}));
