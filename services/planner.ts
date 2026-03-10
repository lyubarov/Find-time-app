import {
  AgentConstraints,
  MeetingOption,
  Participant,
  TimeWindow,
} from "@/types";
import { addMinutes, isAfter, isBefore, parseISO } from "date-fns";

function findIntersections(participants: Participant[]): TimeWindow[] {
  if (participants.length === 0) return [];

  let common = [...participants[0].availability];

  for (let i = 1; i < participants.length; i++) {
    const intersections: TimeWindow[] = [];
    for (const a of common) {
      for (const b of participants[i].availability) {
        const start = isAfter(parseISO(a.start), parseISO(b.start))
          ? a.start
          : b.start;
        const end = isBefore(parseISO(a.end), parseISO(b.end)) ? a.end : b.end;
        if (isBefore(parseISO(start), parseISO(end))) {
          intersections.push({ start, end });
        }
      }
    }
    common = intersections;
  }

  return common;
}

function slotifyWindow(window: TimeWindow, durationMinutes: number) {
  const slots: Array<{ start: Date; end: Date }> = [];
  let current = parseISO(window.start);
  const windowEnd = parseISO(window.end);

  while (true) {
    const slotEnd = addMinutes(current, durationMinutes);
    if (isAfter(slotEnd, windowEnd)) break;
    slots.push({ start: current, end: slotEnd });
    current = addMinutes(current, 30);
  }

  return slots;
}

function scoreSlot(start: Date): number {
  const hour = start.getHours();
  if (hour >= 9 && hour <= 11) return 1.0;
  if (hour >= 14 && hour <= 16) return 0.9;
  if (hour >= 11 && hour <= 13) return 0.75;
  if (hour >= 16 && hour <= 18) return 0.65;
  return 0.4;
}

function buildReasoning(start: Date, score: number): string {
  const hour = start.getHours();
  const day = start.toLocaleDateString("en-US", { weekday: "long" });

  if (score >= 1.0) return `Best morning slot on ${day} — peak focus hours`;
  if (score >= 0.9) return `Great afternoon slot on ${day} — post-lunch energy`;
  if (hour < 13) return `Morning option on ${day}`;
  if (hour < 17) return `Afternoon option on ${day}`;
  return `Evening option on ${day}`;
}

export function rankMeetingTimes(
  participants: Participant[],
  durationMinutes: number,
  constraints: AgentConstraints = {},
): MeetingOption[] {
  const intersections = findIntersections(participants);
  const candidates: Array<{ start: Date; end: Date; score: number }> = [];

  for (const window of intersections) {
    for (const slot of slotifyWindow(window, durationMinutes)) {
      const hour = slot.start.getHours();
      const dayName = slot.start.toLocaleDateString("en-US", {
        weekday: "long",
      });

      if (constraints.preferMorning && hour >= 12) continue;
      if (constraints.preferAfternoon && (hour < 12 || hour >= 17)) continue;
      if (constraints.preferEvening && hour < 17) continue;
      if (constraints.avoidDays?.includes(dayName)) continue;
      if (constraints.thisWeekOnly) {
        const weekFromNow = new Date();
        weekFromNow.setDate(weekFromNow.getDate() + 7);
        if (isAfter(slot.start, weekFromNow)) continue;
      }

      candidates.push({ ...slot, score: scoreSlot(slot.start) });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  const picked: typeof candidates = [];
  for (const c of candidates) {
    const tooClose = picked.some(
      (p) => Math.abs(c.start.getTime() - p.start.getTime()) < 60 * 60 * 1000,
    );
    if (!tooClose) picked.push(c);
    if (picked.length === 3) break;
  }

  return picked.map((s) => ({
    start: s.start.toISOString(),
    end: s.end.toISOString(),
    score: s.score,
    reasoning: buildReasoning(s.start, s.score),
  }));
}
