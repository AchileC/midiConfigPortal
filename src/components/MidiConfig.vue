<template>
  <div class="midi-config">
    <div class="midi-status">
      <span :class="['status-indicator', { 'status-indicator--connected': midiState.isInitialized }]"></span>
      <span>{{ midiState.isInitialized ? 'MIDI Connected' : 'MIDI Disconnected' }}</span>
    </div>

    <div class="midi-controls">
      <div class="midi-control">
        <label class="midi-control__label">Canal MIDI:</label>
        <input 
          type="number" 
          min="1" 
          max="16" 
          class="midi-control__input"
          :value="midiState.midiChannel"
          @input="setMidiChannel($event.target.value)"
        >
      </div>

      <div class="midi-control">
        <label class="midi-control__label">Entrée:</label>
        <select 
          class="midi-control__input" 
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
        <label class="midi-control__label">Sortie:</label>
        <select 
          class="midi-control__input"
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

      <button class="btn btn--reconnect" @click="initializeMidi">
        🔄 Reconnect MIDI
      </button>
    </div>
  </div>
</template>

<script setup>
import { useMidi } from '../composables/useMidi.js';

const { midiState, initializeMidi, setMidiInput, setMidiOutput, setMidiChannel } = useMidi();

initializeMidi();
</script>
