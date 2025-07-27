import { ref, reactive } from 'vue';

// État global MIDI
const midiState = reactive({
  inputs: [],
  outputs: [],
  selectedInput: null,
  selectedOutput: null,
  midiChannel: 1,
  isSupported: false,
  isInitialized: false
});

// Map des contrôleurs MIDI (basé sur votre controllermap.js + ajouts)
const controllerMap = {
  "CTRL_0": 255,
  "CTRL_1": 255,
  "CTRL_2": 255,
  "CTRL_3": 255,
  "CTRL_4": 255,
  "CTRL_5": 255,
  "CTRL_7": 255,
  "MAIN_VOL": 7,
  "CTRL_8": 255,
  "CTRL_9": 255,
  "WF1": 10,
  "OCT1": 11,
  "SHAPE1": 12,
  "CTRL_13": 255,
  "FM_WF": 14,
  "FM_FREQ": 15,
  "FM_DEPTH": 16,
  "FM_FEEDBACK": 17,
  "FM_ATTACK": 18,
  "FM_DECAY": 19,
  "FM_SUSTAIN": 20,
  "FM_RELEASE": 21,
  "CTRL_22": 255,
  "MIX_OSCS": 23,
  "WF2": 24,
  "OCT2": 25,
  "SHAPE2": 26,
  "TRANSPOSE2": 27,
  "TUNE2": 28,
  "CTRL_29": 255,
  "RING_WF": 30,
  "RING_FREQ": 31,
  "RING_FINE": 32,
  "RING_DEPTH": 33,
  "RING_ATTACK": 34,
  "RING_DECAY": 35,
  "RING_SUSTAIN": 36,
  "RING_RELEASE": 37,
  "CTRL_38": 255,
  "NOISE": 39,
  "NOISE_DECAY": 40,
  "NOISE_FILTER_FC": 41,
  "NOISE_FILTER_RESO": 42,
  "ATTACK": 43,
  "DECAY": 44,
  "SUSTAIN": 45,
  "RELEASE": 46,
  "PITCH_ATTACK": 47,
  "PITCH_DECAY": 48,
  "PITCH_SUSTAIN": 49,
  "PITCH_RELEASE": 50,
  "PITCH_ENV_AMOUNT": 51,
  "FILTER_TYPE": 52,
  "FILTER_FC": 53,
  "FILTER_RES": 54,
  "FILTER_GAIN": 55,
  "FLT_ATTACK": 56,
  "FLT_DECAY": 57,
  "FLT_SUSTAIN": 58,
  "FLT_RELEASE": 59,
  "FLT_ENV_AMOUNT": 60,
  "LFO1_FREQ": 61,
  "LFO1_WF": 62,
  "LFO1_SMOO": 63,
  "LFO1_PITCH": 64,
  "LFO1_AMP": 65,
  "LFO1_FC": 66,
  "LFO1_PWM": 67,
  "LFO1_ATTACK": 68,
  "LFO1_DECAY": 69,
  "LFO1_SUSTAIN": 70,
  "LFO1_RELEASE": 71,
  "LFO2_FREQ": 72,
  "LFO2_WF": 73,
  "LFO2_SMOO": 74,
  "LFO2_PITCH": 75,
  "LFO2_AMP": 76,
  "LFO2_FC": 77,
  "LFO2_PWM": 78,
  "LFO2_ATTACK": 79,
  "LFO2_DECAY": 80,
  "LFO2_SUSTAIN": 81,
  "LFO2_RELEASE": 82,
  "LFOS_MIX": 83,
  "REV_TIME": 84,
  "REV_DEPTH": 85,
  "DELAY_TIME": 86,
  "DELAY_FEEDBACK": 87,
  "DELAY_MIX": 88,
  "WAVEFOLDER": 89,
  "GLIDE": 90,
  "SCALE": 91,
  "MAIN_TRANSPOSE": 92,
  "MAIN_TUNE": 93,
  "MEMORY": 94
};

// Composeur MIDI
export function useMidi() {
  
  // Initialiser l'accès MIDI
  const initializeMidi = async () => {
    if (!navigator.requestMIDIAccess) {
      console.warn('WebMIDI not supported in this browser');
      return false;
    }

    try {
      const midi = await navigator.requestMIDIAccess({ sysex: false });
      
      // Récupérer les périphériques
      midiState.inputs = Array.from(midi.inputs.values());
      midiState.outputs = Array.from(midi.outputs.values());
      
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
  const setupInputListener = () => {
    if (midiState.selectedInput) {
      midiState.selectedInput.onmidimessage = handleMidiMessage;
      console.log('MIDI input listener configured for:', midiState.selectedInput.name);
    }
  };

  // Gérer les messages MIDI entrants
  const handleMidiMessage = (event) => {
    const channel = (event.data[0] & 0x0F) + 1;
    const controlType = (event.data[0] & 0xF0);
    const controlNumber = event.data[1];
    const controlValue = event.data[2];

    // Vérifier si c'est le bon canal
    if (channel === midiState.midiChannel) {
      console.log(`MIDI In: Channel ${channel}, Type ${controlType.toString(16)}, CC ${controlNumber}, Value ${controlValue}`);
      
      // Ici, vous pouvez ajouter la logique pour mettre à jour les composants
      // basée sur les messages MIDI entrants
      updateComponentFromMidi(controlNumber, controlValue);
    }
  };

  // Mettre à jour un composant basé sur un message MIDI entrant
  const updateComponentFromMidi = (ccNumber, value) => {
    // Cette fonction sera appelée depuis le composant principal
    // pour mettre à jour l'interface utilisateur
    console.log(`Update component CC${ccNumber} to ${value}`);
    
    // Trouver le nom du contrôleur
    const controllerName = getControllerName(ccNumber);
    console.log(`Controller: ${controllerName}`);
  };

  // Envoyer un message de Control Change
  const sendControlChange = (ccNumber, value, channel = null) => {
    if (!midiState.selectedOutput) {
      console.warn('No MIDI output selected');
      return;
    }

    const midiChannel = channel || midiState.midiChannel;
    const status = 0xB0 | (midiChannel - 1); // Control Change + canal
    const message = [status, ccNumber, value];

    try {
      midiState.selectedOutput.send(message);
      console.log(`MIDI Out: Channel ${midiChannel}, CC ${ccNumber}, Value ${value}`);
    } catch (error) {
      console.error('Failed to send MIDI message:', error);
    }
  };

  // Envoyer un Program Change
  const sendProgramChange = (programNumber, channel = null) => {
    if (!midiState.selectedOutput) {
      console.warn('No MIDI output selected');
      return;
    }

    const midiChannel = channel || midiState.midiChannel;
    const status = 0xC0 | (midiChannel - 1); // Program Change + canal
    const message = [status, programNumber];

    try {
      midiState.selectedOutput.send(message);
      console.log(`MIDI Out: Program Change ${programNumber} on channel ${midiChannel}`);
    } catch (error) {
      console.error('Failed to send program change:', error);
    }
  };

  // Changer le périphérique d'entrée
  const setMidiInput = (device) => {
    midiState.selectedInput = device;
    setupInputListener();
    console.log('MIDI input changed to:', device?.name || 'None');
  };

  // Changer le périphérique de sortie
  const setMidiOutput = (device) => {
    midiState.selectedOutput = device;
    console.log('MIDI output changed to:', device?.name || 'None');
  };

  // Changer le canal MIDI
  const setMidiChannel = (channel) => {
    midiState.midiChannel = Math.max(1, Math.min(16, parseInt(channel)));
    console.log('MIDI channel changed to:', midiState.midiChannel);
  };

  // Obtenir le nom du contrôleur par CC number
  const getControllerName = (ccNumber) => {
    const entry = Object.entries(controllerMap).find(([name, cc]) => cc === ccNumber);
    return entry ? entry[0] : `CC${ccNumber}`;
  };

  // Obtenir le CC number par nom de contrôleur
  const getControllerCC = (name) => {
    return controllerMap[name] || null;
  };

  // Obtenir tous les contrôleurs disponibles
  const getAllControllers = () => {
    return Object.entries(controllerMap)
      .filter(([name, cc]) => cc !== 255) // Filtrer les contrôleurs non assignés
      .map(([name, cc]) => ({ name, cc }));
  };

  return {
    // État
    midiState,
    controllerMap,
    
    // Fonctions
    initializeMidi,
    sendControlChange,
    sendProgramChange,
    setMidiInput,
    setMidiOutput,
    setMidiChannel,
    getControllerName,
    getControllerCC,
    getAllControllers,
    updateComponentFromMidi
  };
}
