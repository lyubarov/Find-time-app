# AI Meeting Coordinator

Mobile app for coordinating meeting times across 2–5 people using an AI agent.

**Stack:** React Native (Expo) · TypeScript · Zustand · date-fns

---

## Setup

```bash
npm install
npx expo start   # press i (iOS) or a (Android)
npm test         # run unit tests
```

---

## Flow

```
Create → Availability → Chat (AI proposes) → Summary
```

1. **Create** — title, duration (15/30/60 min), timezone, participants
2. **Availability** — each participant taps free time blocks per day
3. **Chat** — agent proposes top 3 slots; supports follow-ups ("morning only", "no Friday"); reset filters button clears constraints
4. **Summary** — confirmed time + per-participant conflict status

---

## Architecture

```
UI (screens)
    ↓
Store (Zustand) — useCoordinationStore, useChatStore
    ↓
Services
  agent.ts      — streaming, constraint parsing, orchestration
  planner.ts    — rankMeetingTimes() · summarizeConflicts()
```

**Two agent tools:**
| Tool | When called |
|---|---|
| `rankMeetingTimes(participants, duration, constraints)` | On load + every follow-up |
| `summarizeConflicts(participants, chosenTime)` | After user selects a slot |

---

## Tradeoffs

- **Rule-based planner** instead of real LLM — deterministic, testable, works offline. The `onChunk` streaming interface is ready to swap in a real API call.
- **In-memory state** — `AsyncStorage` removed due to native module issues in Expo Go. Architecture supports MMKV/SQLite as a one-line swap.
- **Mock availability** — time block grid instead of calendar integration, keeps demo fast while producing real `TimeWindow[]` the planner uses.

---

## What I'd Do Next

- Replace `parseConstraints()` with a real LLM tool-use call (streaming interface already in place)
- Connect `expo-calendar` for real availability instead of manual input
- Add a backend + share link for true multi-user coordination
- Push notifications on confirmation via `expo-notifications`