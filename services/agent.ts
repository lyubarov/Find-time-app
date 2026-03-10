import { AgentConstraints, MeetingOption, Participant } from "@/types";
import { rankMeetingTimes } from "./planner";

export function summarizeConflicts(
  participants: Participant[],
  chosenTime: MeetingOption,
): string {
  const slotStart = new Date(chosenTime.start);
  const slotEnd = new Date(chosenTime.end);

  const free: string[] = [];
  const busy: string[] = [];

  for (const p of participants) {
    const isFree = p.availability.some((w) => {
      return new Date(w.start) <= slotStart && new Date(w.end) >= slotEnd;
    });
    isFree ? free.push(p.name) : busy.push(p.name);
  }

  if (busy.length === 0)
    return `All ${free.length} participants are available. Perfect slot!`;
  if (free.length === 0) return `No participants are free at this time.`;
  return `Available (${free.length}): ${free.join(", ")}. Conflict (${busy.length}): ${busy.join(", ")}.`;
}

function parseConstraints(text: string): AgentConstraints {
  const l = text.toLowerCase();
  const c: AgentConstraints = {};

  if (l.match(/morning|early/)) c.preferMorning = true;
  if (l.match(/afternoon|midday|lunch/)) c.preferAfternoon = true;
  if (l.match(/evening|late/)) c.preferEvening = true;
  if (l.match(/friday/)) c.avoidDays = [...(c.avoidDays ?? []), "Friday"];
  if (l.match(/monday/)) c.avoidDays = [...(c.avoidDays ?? []), "Monday"];
  if (l.match(/wednesday/)) c.avoidDays = [...(c.avoidDays ?? []), "Wednesday"];
  if (l.match(/this week|current week/)) c.thisWeekOnly = true;

  return c;
}

async function streamWords(
  text: string,
  onChunk: (chunk: string) => void,
  delayMs = 22,
): Promise<void> {
  for (const word of text.split(" ")) {
    await new Promise((r) => setTimeout(r, delayMs + Math.random() * 18));
    onChunk(word + " ");
  }
}

export const aiAgentService = {
  async getProposals(
    participants: Participant[],
    duration: number,
    onChunk?: (text: string) => void,
  ): Promise<{
    message: string;
    options: MeetingOption[];
    toolCallLog: string;
  }> {
    await new Promise((r) => setTimeout(r, 700));

    const options = rankMeetingTimes(participants, duration);
    const toolCallLog = `rankMeetingTimes({ participants: [${participants.map((p) => p.name).join(", ")}], duration: ${duration} }) → ${options.length} options`;

    const message =
      options.length === 0
        ? `No available time slots found for all participants. Try updating their availability.`
        : `Analyzed schedules for ${participants.length} participant${participants.length > 1 ? "s" : ""}. Found ${options.length} options for a ${duration}-min meeting:`;

    if (onChunk) await streamWords(message, onChunk);

    return { message, options, toolCallLog };
  },

  async refineProposals(
    userMessage: string,
    participants: Participant[],
    duration: number,
    previousConstraints: AgentConstraints,
    onChunk?: (text: string) => void,
  ): Promise<{
    message: string;
    options: MeetingOption[];
    constraints: AgentConstraints;
    toolCallLog: string;
  }> {
    await new Promise((r) => setTimeout(r, 500));

    const merged: AgentConstraints = {
      ...previousConstraints,
      ...parseConstraints(userMessage),
    };
    const options = rankMeetingTimes(participants, duration, merged);
    const toolCallLog = `rankMeetingTimes({ constraints: ${JSON.stringify(merged)}, duration: ${duration} }) → ${options.length} options`;

    const filters: string[] = [];
    if (merged.preferMorning) filters.push("mornings only");
    if (merged.preferAfternoon) filters.push("afternoons only");
    if (merged.preferEvening) filters.push("evenings only");
    if (merged.avoidDays?.length)
      filters.push(`no ${merged.avoidDays.join(", ")}`);
    if (merged.thisWeekOnly) filters.push("this week only");

    const filterStr = filters.length ? ` (${filters.join(", ")})` : "";
    const message =
      options.length === 0
        ? `No slots found with these constraints${filterStr}. Try relaxing the filters.`
        : `Updated proposals${filterStr}:`;

    if (onChunk) await streamWords(message, onChunk);

    return { message, options, constraints: merged, toolCallLog };
  },

  async getConflictSummary(
    participants: Participant[],
    chosenTime: MeetingOption,
  ): Promise<{ summary: string; toolCallLog: string }> {
    await new Promise((r) => setTimeout(r, 400));

    const summary = summarizeConflicts(participants, chosenTime);
    const toolCallLog = `summarizeConflicts({ chosenTime: "${chosenTime.start}", participants: ${participants.length} }) → "${summary}"`;

    return { summary, toolCallLog };
  },
};
