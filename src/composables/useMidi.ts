/* eslint-disable no-unused-vars */
import { reactive } from 'vue';

// Types pour MIDI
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
}

interface Controller {
  name: string;
  cc: number;
}

type ControllerMap = Record<string, number>;

// État global MIDI
const midiState: MIDIState = reactive({
  inputs: [],
  outputs: [],
  selectedInput: null,
  selectedOutput: null,
  midiChannel: 1,
  isSupported: false,
  isInitialized: false
});

// Map des contrôleurs MIDI pour une utilisation facile
const controllerMap: ControllerMap = {
  // Contrôleurs MIDI standards
  "MAIN_VOL": 7,
  "MOD_WHEEL": 1,
  "EXPRESSION": 11,
  "SUSTAIN": 64,
  "PORTAMENTO": 65,
  "REVERB": 91,
  "CHORUS": 93,
  "ATTACK": 73,
  "RELEASE": 72,
  "CUTOFF": 74,
  "RESONANCE": 71,
  "LFO_RATE": 76,
  "LFO_DEPTH": 77,
  "PITCH_BEND": 78,
  
  // Contrôleurs génériques disponibles (plage utilisable pour l'utilisateur)
  ...Object.fromEntries([
    ...Array.from({length: 10}, (_, i) => [`CC_${20 + i}`, 20 + i]),
    ...Array.from({length: 10}, (_, i) => [`CC_${80 + i}`, 80 + i]),
    ...Array.from({length: 18}, (_, i) => [`CC_${102 + i}`, 102 + i])
  ])
};

// Interface pour le retour du composable
interface UseMidiReturn {
  midiState: MIDIState;
  controllerMap: ControllerMap;
  initializeMidi: () => Promise<boolean>;
  sendControlChange: (ccNumber: number, value: number, channel?: number | null) => boolean;
  sendProgramChange: (programNumber: number, channel?: number | null) => boolean;
  setMidiInput: (device: MIDIDevice | null) => void;
  setMidiOutput: (device: MIDIDevice | null) => void;
  setMidiChannel: (channel: number) => void;
  refreshDevices: () => void;
  getControllerName: (ccNumber: number) => string;
  getControllerCC: (name: string) => number | null;
  getAllControllers: () => Controller[];
  isCCAvailable: (ccNumber: number, usedCCs?: number[]) => boolean;
  updateComponentFromMidi: (ccNumber: number, value: number) => void;
}

// Composeur MIDI
export function useMidi(): UseMidiReturn {
  let midiAccess: any = null;

  // Initialiser l'accès MIDI
  const initializeMidi = async (): Promise<boolean> => {
    if (!navigator.requestMIDIAccess) {
      console.warn('WebMIDI not supported in this browser');
      return false;
    }

    try {
      midiAccess = await navigator.requestMIDIAccess({ sysex: false });

      // Récupérer les périphériques
      const updatePorts = () => {
        midiState.inputs = Array.from((midiAccess.inputs as any).values()) as MIDIDevice[];
        midiState.outputs = Array.from((midiAccess.outputs as any).values()) as MIDIDevice[];
        // sélectionner si non set
        if (!midiState.selectedInput && midiState.inputs.length > 0) midiState.selectedInput = midiState.inputs[0];
        if (!midiState.selectedOutput && midiState.outputs.length > 0) midiState.selectedOutput = midiState.outputs[0];
      };

      updatePorts();

      // Écouter les changements de périphériques
      midiAccess.onstatechange = (ev: any) => {
        console.log('MIDI port statechange', ev);
        updatePorts();
      };

      // Sélectionner le premier périphérique par défaut
      if (midiState.inputs.length > 0) {
        midiState.selectedInput = midiState.inputs[0];
        setupInputListener();
      }

      if (midiState.outputs.length > 0) {
        midiState.selectedOutput = midiState.outputs[0];
      }

      midiState.isSupported = true;
      midiState.isInitialized = true;

      console.log('MIDI initialized successfully');
      console.log('Available inputs:', midiState.inputs.map(i => i.name));
      console.log('Available outputs:', midiState.outputs.map(o => o.name));
      return true;
      
    } catch (error) {
      console.error('Failed to initialize MIDI:', error);
      return false;
    }
  };

  // Configurer l'écouteur d'entrée MIDI
  const setupInputListener = (): void => {
    if (midiState.selectedInput) {
      midiState.selectedInput.onmidimessage = handleMidiMessage;
      console.log('MIDI input listener configured for:', midiState.selectedInput.name);
    }
  };

  // Gérer les messages MIDI entrants
  const handleMidiMessage = (event: MIDIMessageEvent): void => {
    const channel = (event.data[0] & 0x0F) + 1;
    const controlType = (event.data[0] & 0xF0);
    const controlNumber = event.data[1];
    const controlValue = event.data[2];

    // Vérifier si c'est le bon canal
    if (channel === midiState.midiChannel && controlType === 0xB0) { // Control Change seulement
      console.log(`MIDI In: Channel ${channel}, CC ${controlNumber}, Value ${controlValue}`);
      
      // Trouver le nom du contrôleur
      const controllerName = getControllerName(controlNumber);
      console.log(`Controller: ${controllerName}`);
      
      // Émettre un événement pour que les composants puissent réagir
      updateComponentFromMidi(controlNumber, controlValue);
    }
  };

  // Mettre à jour un composant basé sur un message MIDI entrant
  const updateComponentFromMidi = (ccNumber: number, value: number): void => {
    console.log(`Update component CC${ccNumber} to ${value}`);
    // Cette fonction peut être étendue pour mettre à jour l'interface utilisateur
    // basée sur les messages MIDI entrants
    // Dispatcher un événement global pour que l'UI puisse réagir (ex: flash)
    try {
      window.dispatchEvent(new CustomEvent('midi-in', { detail: { ccNumber, value } }));
    } catch (e) {
      console.warn('Unable to dispatch midi-in event', e);
    }
  };

  const refreshDevices = (): void => {
    if (!midiAccess) return;
    midiState.inputs = Array.from((midiAccess.inputs as any).values()) as MIDIDevice[];
    midiState.outputs = Array.from((midiAccess.outputs as any).values()) as MIDIDevice[];
    console.log('MIDI devices refreshed');
  };

  // Envoyer un message de Control Change
  const sendControlChange = (ccNumber: number, value: number, channel: number | null = null): boolean => {
    if (!midiState.selectedOutput || !midiState.selectedOutput.send) {
      console.warn('No MIDI output selected');
      return false;
    }

    const midiChannel = channel || midiState.midiChannel;
    const status = 0xB0 | (midiChannel - 1); // Control Change + canal
    const clampedValue = Math.max(0, Math.min(127, Math.round(value))); // S'assurer que la valeur est valide
    const message = [status, ccNumber, clampedValue];

    try {
      midiState.selectedOutput.send(message);
      console.log(`MIDI Out: Channel ${midiChannel}, CC ${ccNumber}, Value ${clampedValue}`);
      return true;
    } catch (error) {
      console.error('Failed to send MIDI message:', error);
      return false;
    }
  };

  // Envoyer un Program Change
  const sendProgramChange = (programNumber: number, channel: number | null = null): boolean => {
    if (!midiState.selectedOutput || !midiState.selectedOutput.send) {
      console.warn('No MIDI output selected');
      return false;
    }

    const midiChannel = channel || midiState.midiChannel;
    const status = 0xC0 | (midiChannel - 1); // Program Change + canal
    const clampedProgram = Math.max(0, Math.min(127, Math.round(programNumber)));
    const message = [status, clampedProgram];

    try {
      midiState.selectedOutput.send(message);
      console.log(`MIDI Out: Program Change ${clampedProgram} on channel ${midiChannel}`);
      return true;
    } catch (error) {
      console.error('Failed to send program change:', error);
      return false;
    }
  };

  // Changer le périphérique d'entrée
  const setMidiInput = (device: MIDIDevice | null): void => {
    midiState.selectedInput = device;
    setupInputListener();
    console.log('MIDI input changed to:', device?.name || 'None');
  };

  // Changer le périphérique de sortie
  const setMidiOutput = (device: MIDIDevice | null): void => {
    midiState.selectedOutput = device;
    console.log('MIDI output changed to:', device?.name || 'None');
  };

  // Changer le canal MIDI
  const setMidiChannel = (channel: number): void => {
    midiState.midiChannel = Math.max(1, Math.min(16, parseInt(channel.toString())));
    console.log('MIDI channel changed to:', midiState.midiChannel);
  };

  // Obtenir le nom du contrôleur par CC number
  const getControllerName = (ccNumber: number): string => {
    const entry = Object.entries(controllerMap).find(([, cc]) => cc === ccNumber);
    return entry ? entry[0] : `CC${ccNumber}`;
  };

  // Obtenir le CC number par nom de contrôleur
  const getControllerCC = (name: string): number | null => {
    return controllerMap[name] || null;
  };

  // Obtenir tous les contrôleurs disponibles
  const getAllControllers = (): Controller[] => {
    return Object.entries(controllerMap)
      .map(([name, cc]) => ({ name, cc }))
      .sort((a, b) => a.cc - b.cc); // Trier par numéro CC
  };

  // Vérifier si un CC est disponible (non utilisé)
  const isCCAvailable = (ccNumber: number, usedCCs: number[] = []): boolean => {
    return !usedCCs.includes(ccNumber) && ccNumber >= 0 && ccNumber <= 127;
  };

  return {
    // État
    midiState,
    controllerMap,
    
    // Fonctions principales
    initializeMidi,
    sendControlChange,
    sendProgramChange,
    
    // Gestion des périphériques
    setMidiInput,
    setMidiOutput,
    setMidiChannel,
    refreshDevices,
    
    // Utilitaires
    getControllerName,
    getControllerCC,
    getAllControllers,
    isCCAvailable,
    updateComponentFromMidi
  };
}