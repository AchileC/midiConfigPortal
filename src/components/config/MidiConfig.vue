<template>
  <div class="midi-config">
    <div class="midi-config__main">
      <div class="midi-status">
        <span
          :class="[
            'status-indicator',
            { 'status-indicator--connected': midiState.isInitialized },
          ]"
        ></span>
        <span>{{
          midiState.isInitialized ? "MIDI Connected" : "MIDI Disconnected"
        }}</span>
      </div>

      <div class="midi-controls">
        <div class="midi-control">
          <label class="midi-control__label" for="midiChannelInput"
            >Canal MIDI:</label
          >
          <input
            id="midiChannelInput"
            type="number"
            min="1"
            max="16"
            class="midi-control__input"
            :value="midiState.midiChannel"
            aria-label="Canal MIDI"
            @input="
              setMidiChannel(
                parseInt(($event.target as HTMLInputElement).value, 10) || 1
              )
            "
          />
        </div>

        <div class="midi-control">
          <label class="midi-control__label" for="midiInputSelect"
            >Entrée:</label
          >
          <select
            id="midiInputSelect"
            class="midi-control__input"
            aria-label="Sélection entrée MIDI"
            @change="onInputSelected($event)"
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
          <label class="midi-control__label" for="midiOutputSelect"
            >Sortie:</label
          >
          <select
            id="midiOutputSelect"
            class="midi-control__input"
            aria-label="Sélection sortie MIDI"
            @change="onOutputSelected($event)"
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
        <button class="btn btn--refresh" @click="refreshDevices">
          🔁 Refresh devices
        </button>
      </div>
    </div>

    <!-- MIDI Monitor -->
    <div class="midi-monitor">
      <div class="midi-monitor__header">
        <h3>MIDI Monitor</h3>
        <div class="midi-monitor__header-actions">
          <button
            class="btn btn--toggle"
            :title="isMonitorExpanded ? 'Réduire' : 'Développer'"
            @click="isMonitorExpanded = !isMonitorExpanded"
          >
            {{ isMonitorExpanded ? "▼" : "▶" }}
          </button>
          <button class="btn btn--clear-logs" @click="clearLogs">
            🗑️ Clear
          </button>
        </div>
      </div>
      <div
        v-if="isMonitorExpanded"
        ref="logsContainer"
        class="midi-monitor__logs"
      >
        <div v-if="midiState.logs.length === 0" class="midi-monitor__empty">
          Aucun message MIDI... Essayez de bouger un contrôle sur votre synthé !
        </div>
        <div
          v-for="(log, index) in midiState.logs"
          :key="index"
          :class="['midi-monitor__log', `midi-monitor__log--${log.type}`]"
        >
          <span class="midi-monitor__log-time">{{
            formatTime(log.timestamp)
          }}</span>
          <span
            :class="[
              'midi-monitor__log-type',
              `midi-monitor__log-type--${log.type}`,
            ]"
          >
            {{ log.type.toUpperCase() }}
          </span>
          <span class="midi-monitor__log-message">{{ log.message }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useMidi } from "@/composables/useMidi.js";

const isMonitorExpanded = ref(false);

const {
  midiState,
  initializeMidi,
  setMidiInput,
  setMidiOutput,
  setMidiChannel,
  refreshDevices,
} = useMidi();

initializeMidi();

function onInputSelected(e: Event) {
  const name = (e.target as HTMLSelectElement).value;
  const found = midiState.inputs.find((d: any) => d.name === name) || null;
  setMidiInput(found);
}

function onOutputSelected(e: Event) {
  const name = (e.target as HTMLSelectElement).value;
  const found = midiState.outputs.find((d: any) => d.name === name) || null;
  setMidiOutput(found);
}

function clearLogs() {
  midiState.logs.length = 0;
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 1,
  });
}
</script>
