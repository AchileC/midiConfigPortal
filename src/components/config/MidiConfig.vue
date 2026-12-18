<template>
  <div ref="midiRoot" class="midi-config">
    <!-- Compact trigger visible on narrow viewports (<= 960px) -->
    <button
      type="button"
      class="midi-status midi-status--trigger"
      :aria-expanded="popoverOpen ? 'true' : 'false'"
      aria-label="Toggle MIDI I/O settings"
      @click="popoverOpen = !popoverOpen"
    >
      <span
        :class="[
          'status-indicator',
          { 'status-indicator--connected': midiState.isInitialized },
        ]"
      ></span>
      <span class="midi-status__label">{{
        midiState.isInitialized ? "MIDI" : "MIDI Off"
      }}</span>
      <svg-icon
        type="mdi"
        :path="mdiChevronDown"
        :size="14"
        class="midi-status__chev"
        aria-hidden="true"
      />
    </button>

    <!-- Inline on desktop (> 960px), dropdown popover on mobile/tablet -->
    <div :class="['midi-controls', { 'midi-controls--open': popoverOpen }]">
      <div class="midi-status midi-status--desktop" aria-live="polite">
        <span
          :class="[
            'status-indicator',
            { 'status-indicator--connected': midiState.isInitialized },
          ]"
        ></span>
        <span>{{ midiState.isInitialized ? "MIDI On" : "MIDI Off" }}</span>
      </div>

      <div class="midi-control">
        <label class="midi-control__label" for="midiChannelInput">Ch</label>
        <input
          id="midiChannelInput"
          type="number"
          min="1"
          max="16"
          class="midi-control__input"
          :value="midiState.midiChannel"
          aria-label="MIDI Channel"
          @input="
            setMidiChannel(
              parseInt(($event.target as HTMLInputElement).value, 10) || 1
            )
          "
        />
      </div>

      <div class="midi-control">
        <label class="midi-control__label" for="midiInputSelect">In</label>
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
        <label class="midi-control__label" for="midiOutputSelect">Out</label>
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
        type="button"
        class="btn btn--refresh btn--icon-compact"
        title="Refresh MIDI devices"
        aria-label="Refresh MIDI devices"
        @click="refreshOrReconnect"
      >
        <svg-icon type="mdi" :path="mdiRefresh" :size="15" aria-hidden="true" />
      </button>

      <button
        type="button"
        class="btn btn--midi-monitor"
        title="Toggle MIDI Monitor"
        @click="handleToggleMonitor"
      >
        <span class="btn-icon-label">
          <svg-icon
            type="mdi"
            :path="mdiChartLine"
            :size="15"
            aria-hidden="true"
          />
          <span>Monitor</span>
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { useMidi } from "@/composables/useMidi.js";
import { mdiRefresh, mdiChartLine, mdiChevronDown } from "@mdi/js";

const emit = defineEmits(["toggle-midi-monitor"]);

const {
  midiState,
  setMidiInput,
  setMidiOutput,
  setMidiChannel,
  refreshOrReconnect,
} = useMidi();

const popoverOpen = ref(false);
const midiRoot = ref<HTMLElement | null>(null);

function handleToggleMonitor() {
  popoverOpen.value = false;
  emit("toggle-midi-monitor");
}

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

function onDocClick(e: MouseEvent) {
  if (
    popoverOpen.value &&
    midiRoot.value &&
    !midiRoot.value.contains(e.target as Node)
  ) {
    popoverOpen.value = false;
  }
}

function onKeydown(e: KeyboardEvent) {
  if (popoverOpen.value && e.key === "Escape") {
    popoverOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener("click", onDocClick);
  window.addEventListener("keydown", onKeydown);
});

onUnmounted(() => {
  document.removeEventListener("click", onDocClick);
  window.removeEventListener("keydown", onKeydown);
});
</script>

<style scoped>
.midi-config {
  position: relative;
}

.midi-status--trigger {
  display: none;
  cursor: pointer;
  font-family: var(--font-sans);
  min-height: 36px;
}

.midi-status__chev {
  color: var(--text-muted);
}

.btn-icon-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.btn--icon-compact {
  padding: 6px 8px;
  min-width: 36px;
}

@media (max-width: 1024px) {
  .midi-status--trigger {
    display: inline-flex;
  }

  .midi-status--desktop {
    display: none;
  }

  .midi-controls {
    display: none;
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    z-index: 80;
    min-width: 260px;
    max-width: calc(100vw - 24px);
    padding: 12px;
    background: var(--bg-panel);
    border: 1px solid var(--border-medium);
    border-radius: var(--border-radius-lg);
    box-shadow: var(--shadow-lg);
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .midi-controls.midi-controls--open {
    display: flex;
  }

  .midi-control {
    justify-content: space-between;
  }

  .midi-control__input {
    flex: 1;
    max-width: 180px;
  }
}

@media (max-width: 480px) {
  .midi-status__label {
    display: none;
  }
}
</style>
