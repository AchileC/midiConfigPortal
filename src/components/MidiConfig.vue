<template>
  <div class="midi-config">
    <div class="midi-status">
      <span :class="['status-indicator', { 'status-indicator--connected': midiState.isInitialized }]"></span>
      <span>{{ midiState.isInitialized ? 'MIDI Connected' : 'MIDI Disconnected' }}</span>
    </div>

    <div class="midi-controls">
      <div class="midi-control">
        <label class="midi-control__label" for="midiChannelInput">Canal MIDI:</label>
        <input 
          id="midiChannelInput"
          type="number" 
          min="1" 
          max="16" 
          class="midi-control__input"
          :value="midiState.midiChannel"
          aria-label="Canal MIDI"
          @input="setMidiChannel($event.target.value)"
        >
      </div>

      <div class="midi-control">
        <label class="midi-control__label" for="midiInputSelect">Entrée:</label>
        <select 
          id="midiInputSelect"
          class="midi-control__input" 
          aria-label="Sélection entrée MIDI"
          @change="setMidiInput(midiState.inputs.find(d => d.name === $event.target.value))"
        >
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
        <label class="midi-control__label" for="midiOutputSelect">Sortie:</label>
        <select 
          id="midiOutputSelect"
          class="midi-control__input"
          aria-label="Sélection sortie MIDI"
          @change="setMidiOutput(midiState.outputs.find(d => d.name === $event.target.value))"
        >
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

      <button class="btn btn--reconnect" aria-label="Reconnecter MIDI" @click="initializeMidi">
          🔄 Reconnect MIDI
        </button>
      <button class="btn btn--refresh" aria-label="Actualiser périphériques MIDI" @click="refreshDevices">
        🔁 Refresh devices
      </button>
    </div>
  </div>
</template>

<script setup>
import { useMidi } from '../composables/useMidi.js';

const { midiState, initializeMidi, setMidiInput, setMidiOutput, setMidiChannel, refreshDevices } = useMidi();

initializeMidi();
</script>
