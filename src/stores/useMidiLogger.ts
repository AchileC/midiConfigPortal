import { reactive } from "vue";

export interface MIDILogEntry {
  timestamp: number;
  type: "in" | "out" | "info" | "error";
  message: string;
}

interface MIDILoggerState {
  logs: MIDILogEntry[];
}

const MAX_LOGS = 50;

const state: MIDILoggerState = reactive({
  logs: [],
});

export function addLog(
  type: "in" | "out" | "info" | "error",
  message: string
): void {
  state.logs.unshift({
    timestamp: Date.now(),
    type,
    message,
  });

  if (state.logs.length > MAX_LOGS) {
    state.logs.pop();
  }
}

export function clearLogs(): void {
  state.logs.splice(0, state.logs.length);
}

export function getLogs(): readonly MIDILogEntry[] {
  return state.logs;
}

export function useMidiLogger() {
  return {
    logs: state.logs,
    addLog,
    clearLogs,
    getLogs,
  };
}
