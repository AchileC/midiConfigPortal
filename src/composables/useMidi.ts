import { reactive } from "vue";

interface MIDIDevice {
  id: string;
  name: string;
  manufacturer: string;
  state: string;
  connection: string;
  send?: (data: number[] | Uint8Array, timestamp?: number) => void;
  onmidimessage?: (event: MIDIMessageEvent) => void;
}

interface MIDIMessageEvent {
  data: Uint8Array;
  timeStamp: number;
}

interface MIDIState {
  inputs: MIDIDevice[];
  outputs: MIDIDevice[];
  selectedInput: MIDIDevice | null;
  selectedOutput: MIDIDevice | null;
  midiChannel: number;
  isSupported: boolean;
  isInitialized: boolean;
  logs: MIDILogEntry[];
}

interface MIDILogEntry {
  timestamp: number;
  type: "in" | "out" | "info" | "error";
  message: string;
}

interface Controller {
  name: string;
  cc: number;
}

type ControllerMap = Record<string, number>;

const midiState: MIDIState = reactive({
  inputs: [],
  outputs: [],
  selectedInput: null,
  selectedOutput: null,
  midiChannel: 1,
  isSupported: false,
  isInitialized: false,
  logs: [],
});

const MAX_LOGS = 50;

const addLog = (
  type: "in" | "out" | "info" | "error",
  message: string
): void => {
  midiState.logs.unshift({
    timestamp: Date.now(),
    type,
    message,
  });
  if (midiState.logs.length > MAX_LOGS) {
    midiState.logs.pop();
  }
};

const controllerMap: ControllerMap = {
  MAIN_VOL: 7,
  MOD_WHEEL: 1,
  EXPRESSION: 11,
  SUSTAIN: 64,
  PORTAMENTO: 65,
  REVERB: 91,
  CHORUS: 93,
  ATTACK: 73,
  RELEASE: 72,
  CUTOFF: 74,
  RESONANCE: 71,
  LFO_RATE: 76,
  LFO_DEPTH: 77,
  PITCH_BEND: 78,

  ...Object.fromEntries([
    ...Array.from({ length: 10 }, (_, i) => [`CC_${20 + i}`, 20 + i]),
    ...Array.from({ length: 10 }, (_, i) => [`CC_${80 + i}`, 80 + i]),
    ...Array.from({ length: 18 }, (_, i) => [`CC_${102 + i}`, 102 + i]),
  ]),
};

interface UseMidiReturn {
  midiState: MIDIState;
  controllerMap: ControllerMap;
  initializeMidi: () => Promise<boolean>;
  sendControlChange: (
    ccNumber: number,
    value: number,
    channel?: number | null
  ) => boolean;
  sendProgramChange: (
    programNumber: number,
    channel?: number | null
  ) => boolean;
  setMidiInput: (device: MIDIDevice | null) => void;
  setMidiOutput: (device: MIDIDevice | null) => void;
  setMidiChannel: (channel: number) => void;
  refreshDevices: () => void;
  refreshOrReconnect: () => Promise<boolean>;
  getControllerName: (ccNumber: number) => string;
  getControllerCC: (name: string) => number | null;
  getAllControllers: () => Controller[];
  isCCAvailable: (ccNumber: number, usedCCs?: number[]) => boolean;
  updateComponentFromMidi: (ccNumber: number, value: number) => void;
}

export function useMidi(): UseMidiReturn {
  let midiAccess: any = null;

  const updatePorts = (): void => {
    if (!midiAccess) return;
    midiState.inputs = Array.from(
      (midiAccess.inputs as any).values()
    ) as MIDIDevice[];
    midiState.outputs = Array.from(
      (midiAccess.outputs as any).values()
    ) as MIDIDevice[];
    if (!midiState.selectedInput && midiState.inputs.length > 0)
      midiState.selectedInput = midiState.inputs[0];
    if (!midiState.selectedOutput && midiState.outputs.length > 0)
      midiState.selectedOutput = midiState.outputs[0];
  };

  const initializeMidi = async (): Promise<boolean> => {
    if (!navigator.requestMIDIAccess) {
      console.warn(
        "WebMIDI API non disponible dans ce navigateur. " +
          "Veuillez utiliser Chrome, Edge ou Opera pour accéder aux fonctionnalités MIDI."
      );
      midiState.isSupported = false;
      midiState.isInitialized = false;
      return false;
    }

    try {
      midiAccess = await navigator.requestMIDIAccess({ sysex: false });

      updatePorts();

      midiAccess.onstatechange = (ev: any) => {
        console.log("MIDI port statechange", ev);
        updatePorts();
      };

      if (midiState.inputs.length > 0) {
        setupInputListener();
      }

      midiState.isSupported = true;
      midiState.isInitialized = true;

      console.log("MIDI initialized successfully");
      addLog(
        "info",
        `MIDI initialized - ${midiState.inputs.length} input(s), ${midiState.outputs.length} output(s)`
      );
      console.log(
        "Available inputs:",
        midiState.inputs.map((i) => i.name)
      );
      console.log(
        "Available outputs:",
        midiState.outputs.map((o) => o.name)
      );
      return true;
    } catch (error) {
      console.error("Failed to initialize MIDI:", error);
      addLog("error", `Failed to initialize MIDI: ${error}`);
      return false;
    }
  };

  const setupInputListener = (): void => {
    if (midiState.selectedInput) {
      midiState.selectedInput.onmidimessage = handleMidiMessage;
      console.log(
        "MIDI input listener configured for:",
        midiState.selectedInput.name
      );
    }
  };

  const handleMidiMessage = (event: MIDIMessageEvent): void => {
    const channel = (event.data[0] & 0x0f) + 1;
    const controlType = event.data[0] & 0xf0;
    const controlNumber = event.data[1];
    const controlValue = event.data[2];

    if (channel === midiState.midiChannel && controlType === 0xb0) {
      const controllerName = getControllerName(controlNumber);
      const logMessage = `Ch${channel} CC${controlNumber} (${controllerName}) = ${controlValue}`;
      console.log(`MIDI In: ${logMessage}`);
      addLog("in", logMessage);

      updateComponentFromMidi(controlNumber, controlValue);
    } else {
      const typeStr =
        controlType === 0x90
          ? "Note On"
          : controlType === 0x80
          ? "Note Off"
          : `Type 0x${controlType.toString(16)}`;
      addLog(
        "info",
        `Ch${channel} ${typeStr} - Ignored (listening on Ch${midiState.midiChannel})`
      );
    }
  };

  const updateComponentFromMidi = (ccNumber: number, value: number): void => {
    console.log(`Update component CC${ccNumber} to ${value}`);
    try {
      window.dispatchEvent(
        new CustomEvent("midi-in", { detail: { ccNumber, value } })
      );
    } catch (e) {
      console.warn("Unable to dispatch midi-in event", e);
    }
  };

  const refreshDevices = (): void => {
    if (!midiAccess) return;
    updatePorts();

    if (midiState.selectedInput) {
      setupInputListener();
    }

    console.log("MIDI devices refreshed");
    addLog(
      "info",
      `MIDI devices refreshed - ${midiState.inputs.length} input(s), ${midiState.outputs.length} output(s)`
    );
  };

  const refreshOrReconnect = async (): Promise<boolean> => {
    if (midiState.isInitialized) {
      refreshDevices();
      return true;
    }
    return await initializeMidi();
  };

  const sendControlChange = (
    ccNumber: number,
    value: number,
    channel: number | null = null
  ): boolean => {
    if (!midiState.selectedOutput || !midiState.selectedOutput.send) {
      console.warn("No MIDI output selected");
      return false;
    }

    const midiChannel = channel || midiState.midiChannel;
    const status = 0xb0 | (midiChannel - 1);
    const clampedValue = Math.max(0, Math.min(127, Math.round(value)));
    const message = [status, ccNumber, clampedValue];

    try {
      midiState.selectedOutput.send(message);
      const logMessage = `Ch${midiChannel} CC${ccNumber} = ${clampedValue}`;
      console.log(`MIDI Out: ${logMessage}`);
      addLog("out", logMessage);
      return true;
    } catch (error) {
      console.error("Failed to send MIDI message:", error);
      addLog("error", `Failed to send CC${ccNumber}: ${error}`);
      return false;
    }
  };

  const sendProgramChange = (
    programNumber: number,
    channel: number | null = null
  ): boolean => {
    if (!midiState.selectedOutput || !midiState.selectedOutput.send) {
      console.warn("No MIDI output selected");
      return false;
    }

    const midiChannel = channel || midiState.midiChannel;
    const status = 0xc0 | (midiChannel - 1);
    const clampedProgram = Math.max(
      0,
      Math.min(127, Math.round(programNumber))
    );
    const message = [status, clampedProgram];

    try {
      midiState.selectedOutput.send(message);
      console.log(
        `MIDI Out: Program Change ${clampedProgram} on channel ${midiChannel}`
      );
      return true;
    } catch (error) {
      console.error("Failed to send program change:", error);
      return false;
    }
  };

  const setMidiInput = (device: MIDIDevice | null): void => {
    midiState.selectedInput = device;
    setupInputListener();
    const deviceName = device?.name || "None";
    console.log("MIDI input changed to:", deviceName);
    addLog("info", `Input: ${deviceName}`);
  };

  const setMidiOutput = (device: MIDIDevice | null): void => {
    midiState.selectedOutput = device;
    const deviceName = device?.name || "None";
    console.log("MIDI output changed to:", deviceName);
    addLog("info", `Output: ${deviceName}`);
  };

  const setMidiChannel = (channel: number): void => {
    midiState.midiChannel = Math.max(
      1,
      Math.min(16, parseInt(channel.toString()))
    );
    console.log("MIDI channel changed to:", midiState.midiChannel);
  };

  const getControllerName = (ccNumber: number): string => {
    const entry = Object.entries(controllerMap).find(
      ([, cc]) => cc === ccNumber
    );
    return entry ? entry[0] : `CC${ccNumber}`;
  };

  const getControllerCC = (name: string): number | null => {
    return controllerMap[name] || null;
  };

  const getAllControllers = (): Controller[] => {
    return Object.entries(controllerMap)
      .map(([name, cc]) => ({ name, cc }))
      .sort((a, b) => a.cc - b.cc);
  };

  const isCCAvailable = (ccNumber: number, usedCCs: number[] = []): boolean => {
    return !usedCCs.includes(ccNumber) && ccNumber >= 0 && ccNumber <= 127;
  };

  return {
    midiState,
    controllerMap,

    initializeMidi,
    sendControlChange,
    sendProgramChange,

    setMidiInput,
    setMidiOutput,
    setMidiChannel,
    refreshDevices,
    refreshOrReconnect,

    getControllerName,
    getControllerCC,
    getAllControllers,
    isCCAvailable,
    updateComponentFromMidi,
  };
}
