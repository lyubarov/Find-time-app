import { summarizeConflicts } from "./services/agent";
import { rankMeetingTimes } from "./services/planner";
import { MeetingOption, Participant } from "./types";


function makeParticipant(id: string, name: string, startH: number, endH: number, daysFromNow = 3): Participant {
  const base = new Date();
  base.setDate(base.getDate() + daysFromNow);
  const start = new Date(base); start.setHours(startH, 0, 0, 0);
  const end = new Date(base);   end.setHours(endH, 0, 0, 0);
  return { id, name, role: "Test", availability: [{ start: start.toISOString(), end: end.toISOString() }] };
}

const futureSlot: MeetingOption = (() => {
  const d = new Date(); d.setDate(d.getDate() + 3);
  const s = new Date(d); s.setHours(10, 0, 0, 0);
  const e = new Date(d); e.setHours(10, 30, 0, 0);
  return { start: s.toISOString(), end: e.toISOString(), score: 1, reasoning: "test" };
})();

// rankMeetingTimes

test("returns empty array when participants have no overlapping availability", () => {
  const alice = makeParticipant("1", "Alice", 9, 11);
  const bob   = makeParticipant("2", "Bob",  14, 17);
  expect(rankMeetingTimes([alice, bob], 30)).toEqual([]);
});

test("returns max 3 options and each slot matches requested duration", () => {
  const alice = makeParticipant("1", "Alice", 9, 18);
  const bob   = makeParticipant("2", "Bob",   9, 18);
  const result = rankMeetingTimes([alice, bob], 60);
  expect(result.length).toBeLessThanOrEqual(3);
  result.forEach((opt) => {
    const ms = new Date(opt.end).getTime() - new Date(opt.start).getTime();
    expect(ms).toBe(60 * 60 * 1000);
  });
});

test("preferMorning constraint returns only slots before 12:00", () => {
  const alice = makeParticipant("1", "Alice", 9, 18);
  const result = rankMeetingTimes([alice], 30, { preferMorning: true });
  result.forEach((opt) => expect(new Date(opt.start).getHours()).toBeLessThan(12));
});

test("avoidDays removes slots on the specified day", () => {
  const alice: Participant = {
    id: "1", name: "Alice", role: "Test",
    availability: Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() + i + 1);
      const s = new Date(d); s.setHours(9, 0, 0, 0);
      const e = new Date(d); e.setHours(18, 0, 0, 0);
      return { start: s.toISOString(), end: e.toISOString() };
    }),
  };
  const result = rankMeetingTimes([alice], 30, { avoidDays: ["Friday"] });
  result.forEach((opt) => {
    expect(new Date(opt.start).toLocaleDateString("en-US", { weekday: "long" })).not.toBe("Friday");
  });
});

// summarizeConflicts

test("returns perfect message when all participants are free", () => {
  const alice = makeParticipant("1", "Alice", 9, 18);
  const bob   = makeParticipant("2", "Bob",   9, 18);
  const result = summarizeConflicts([alice, bob], futureSlot);
  expect(result.toLowerCase()).toContain("perfect");
});

test("lists busy participant names when conflict exists", () => {
  const alice = makeParticipant("1", "Alice", 9, 18);
  const bob   = makeParticipant("2", "Bob",  14, 18); // not free at 10:00
  const result = summarizeConflicts([alice, bob], futureSlot);
  expect(result).toContain("Bob");
  expect(result).toContain("Conflict");
  expect(result).toContain("Alice");
});
