<template>
  <div class="midi-config">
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
          >Midi Channel:</label
        >
        <input
          id="midiChannelInput"
          type="number"
          min="1"
          max="16"
          class="midi-control__input"
          :value="midiState.midiChannel"
          aria-label="Midi Channel"
          @input="
            setMidiChannel(
              parseInt(($event.target as HTMLInputElement).value, 10) || 1
            )
          "
        />
      </div>

      <div class="midi-control">
        <label class="midi-control__label" for="midiInputSelect">Input:</label>
        <select
          id="midiInputSelect"
          class="midi-control__input"
          aria-label="Select MIDI input"
          @change="onInputSelected($event)"
        >
          <option value="">None</option>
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
          >Output:</label
        >
        <select
          id="midiOutputSelect"
          class="midi-control__input"
          aria-label="Select MIDI output"
          @change="onOutputSelected($event)"
        >
          <option value="">None</option>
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

      <button
        class="btn btn--refresh"
        title="Refresh devices or reconnect if needed"
        @click="refreshOrReconnect"
      >
        <span class="btn-icon-label">
          <svg-icon type="mdi" :path="mdiRefresh" :size="14" />
          <span>Refresh MIDI</span>
        </span>
      </button>
      <button
        class="btn btn--midi-monitor"
        title="Toggle MIDI Monitor"
        @click="$emit('toggle-midi-monitor')"
      >
        <span class="btn-icon-label">
          <svg-icon type="mdi" :path="mdiChartLine" :size="14" />
          <span>MIDI Monitor</span>
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useMidi } from "@/composables/useMidi.js";
import { mdiRefresh, mdiChartLine } from "@mdi/js";

defineEmits(["toggle-midi-monitor"]);

const {
  midiState,
  initializeMidi,
  setMidiInput,
  setMidiOutput,
  setMidiChannel,
  refreshDevices,
  refreshOrReconnect,
} = useMidi();

initializeMidi();

function onInputSelected(e: Event) {
  const name = (e.target as HTMLSelectElement).value;
  const found =
    (midiState.inputs.find((d: MIDIInput) => d.name === name) as
      | MIDIInput
      | undefined) || null;
  setMidiInput(found);
}

function onOutputSelected(e: Event) {
  const name = (e.target as HTMLSelectElement).value;
  const found =
    (midiState.outputs.find((d: MIDIOutput) => d.name === name) as
      | MIDIOutput
      | undefined) || null;
  setMidiOutput(found);
}
</script>

<style scoped>
.btn-icon-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
</style>
