export type MeetingDuration = 15 | 30 | 60;

export interface TimeWindow {
  start: string;
  end: string;
}

export interface MeetingOption extends TimeWindow {
  score: number;
  reasoning: string;
}

export interface Participant {
  id: string;
  name: string;
  role: string;
  availability: TimeWindow[];
}

export interface Coordination {
  id: string;
  title: string;
  duration: MeetingDuration;
  timezone: string;
  participants: Participant[];
  selectedTime?: MeetingOption;
  conflictSummary?: string;
  status: "pending" | "confirmed";
  createdAt: string;
}

export interface AgentConstraints {
  preferMorning?: boolean;
  preferAfternoon?: boolean;
  preferEvening?: boolean;
  avoidDays?: string[];
  thisWeekOnly?: boolean;
}
