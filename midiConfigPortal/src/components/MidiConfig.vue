<template>
  <div class="midi-config">
    <div class="midi-status">
      <span :class="['status-indicator', { 'connected': midiState.isInitialized }]"></span>
      <span>{{ midiState.isInitialized ? 'MIDI Connected' : 'MIDI Disconnected' }}</span>
    </div>

    <div class="midi-controls">
      <div class="midi-control">
        <label>Canal MIDI:</label>
        <input 
          type="number" 
          min="1" 
          max="16" 
          :value="midiState.midiChannel"
          @input="setMidiChannel($event.target.value)"
        >
      </div>

      <div class="midi-control">
        <label>Entrée:</label>
        <select @change="setMidiInput(midiState.inputs.find(d => d.name === $event.target.value))">
          <option value="">Aucune</option>
          <option 
            v-for="device in midiState.inputs" 
            :key="device.id"
            :value="device.name"
            :selected="midiState.selectedInput?.name === device.name"
          >
            {{ device.name }}
          </option>
        </select>
      </div>

      <div class="midi-control">
        <label>Sortie:</label>
        <select @change="setMidiOutput(midiState.outputs.find(d => d.name === $event.target.value))">
          <option value="">Aucune</option>
          <option 
            v-for="device in midiState.outputs" 
            :key="device.id"
            :value="device.name"
            :selected="midiState.selectedOutput?.name === device.name"
          >
            {{ device.name }}
          </option>
        </select>
      </div>

      <button @click="initializeMidi" class="reconnect-btn">
        🔄 Reconnect MIDI
      </button>
    </div>
  </div>
</template>

<script setup>
import { useMidi } from '../composables/useMidi.js';

const { midiState, initializeMidi, setMidiInput, setMidiOutput, setMidiChannel } = useMidi();

// Initialiser MIDI au montage
initializeMidi();
</script>

<style scoped>
.midi-config {
  background-color: #2c3e50;
  color: white;
  padding: 10px 20px;
  display: flex;
  align-items: center;
  gap: 20px;
  border-bottom: 1px solid #34495e;
}

.midi-status {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: #e74c3c;
  transition: background-color 0.3s;
}

.status-indicator.connected {
  background-color: #27ae60;
}

.midi-controls {
  display: flex;
  align-items: center;
  gap: 15px;
  flex: 1;
}

.midi-control {
  display: flex;
  align-items: center;
  gap: 5px;
}

.midi-control label {
  font-size: 12px;
  font-weight: bold;
  white-space: nowrap;
}

.midi-control input, .midi-control select {
  padding: 4px 6px;
  border: 1px solid #34495e;
  border-radius: 3px;
  background-color: #34495e;
  color: white;
  font-size: 12px;
}

.midi-control input:focus, .midi-control select:focus {
  outline: none;
  border-color: #3498db;
}

.reconnect-btn {
  background-color: #3498db;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.2s;
}

.reconnect-btn:hover {
  background-color: #2980b9;
}
</style>
