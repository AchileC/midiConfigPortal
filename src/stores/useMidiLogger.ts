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

/**
 * Add a new log entry
 */
export function addLog(
  type: "in" | "out" | "info" | "error",
  message: string
): void {
  state.logs.unshift({
    timestamp: Date.now(),
    type,
    message,
  });

  // Maintain max size
  if (state.logs.length > MAX_LOGS) {
    state.logs.pop();
  }
}

/**
 * Clear all logs
 */
export function clearLogs(): void {
  state.logs.splice(0, state.logs.length);
}

/**
 * Get all logs (reactive)
 */
export function getLogs(): readonly MIDILogEntry[] {
  return state.logs;
}

/**
 * Composable for MIDI logging
 */
export function useMidiLogger() {
  return {
    logs: state.logs,
    addLog,
    clearLogs,
    getLogs,
  };
}
