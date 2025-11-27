<template>
  <div
    v-if="isVisible"
    ref="floatingWindow"
    class="floating-midi-monitor"
    :style="{ left: `${position.x}px`, top: `${position.y}px` }"
  >
    <div
      class="floating-midi-monitor__header"
      @mousedown="startDrag"
      @touchstart="startDrag"
    >
      <h3>MIDI Monitor</h3>
      <button class="btn btn--close" title="Fermer" @click="$emit('close')">
        ✕
      </button>
    </div>
    <div class="floating-midi-monitor__content">
      <div class="floating-midi-monitor__actions">
        <button class="btn btn--clear-logs" @click="clearLogs">🗑️ Clear</button>
      </div>
      <div ref="logsContainer" class="floating-midi-monitor__logs">
        <div
          v-if="midiState.logs.length === 0"
          class="floating-midi-monitor__empty"
        >
          Aucun message MIDI... Essayez de bouger un contrôle sur votre synthé !
        </div>
        <div
          v-for="(log, index) in midiState.logs"
          :key="index"
          :class="[
            'floating-midi-monitor__log',
            `floating-midi-monitor__log--${log.type}`,
          ]"
        >
          <span class="floating-midi-monitor__log-time">{{
            formatTime(log.timestamp)
          }}</span>
          <span
            :class="[
              'floating-midi-monitor__log-type',
              `floating-midi-monitor__log-type--${log.type}`,
            ]"
          >
            {{ log.type.toUpperCase() }}
          </span>
          <span class="floating-midi-monitor__log-message">{{
            log.message
          }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, watch } from "vue";
import { useMidi } from "@/composables/useMidi.js";

const props = defineProps({
  isVisible: { type: Boolean, default: false },
});

const emit = defineEmits(["close"]);

const { midiState } = useMidi();

const floatingWindow = ref<HTMLElement | null>(null);
const logsContainer = ref<HTMLElement | null>(null);
const position = ref({ x: 100, y: 100 });
const isDragging = ref(false);
const dragOffset = ref({ x: 0, y: 0 });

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

function startDrag(e: MouseEvent | TouchEvent) {
  isDragging.value = true;

  const clientX = e instanceof MouseEvent ? e.clientX : e.touches[0].clientX;
  const clientY = e instanceof MouseEvent ? e.clientY : e.touches[0].clientY;

  dragOffset.value = {
    x: clientX - position.value.x,
    y: clientY - position.value.y,
  };

  const moveHandler = (moveEvent: MouseEvent | TouchEvent) => {
    if (!isDragging.value) return;

    const moveClientX =
      moveEvent instanceof MouseEvent
        ? moveEvent.clientX
        : moveEvent.touches[0].clientX;
    const moveClientY =
      moveEvent instanceof MouseEvent
        ? moveEvent.clientY
        : moveEvent.touches[0].clientY;

    position.value = {
      x: moveClientX - dragOffset.value.x,
      y: moveClientY - dragOffset.value.y,
    };
  };

  const stopDrag = () => {
    isDragging.value = false;
    document.removeEventListener("mousemove", moveHandler as any);
    document.removeEventListener("mouseup", stopDrag);
    document.removeEventListener("touchmove", moveHandler as any);
    document.removeEventListener("touchend", stopDrag);
  };

  document.addEventListener("mousemove", moveHandler as any);
  document.addEventListener("mouseup", stopDrag);
  document.addEventListener("touchmove", moveHandler as any);
  document.addEventListener("touchend", stopDrag);
}

// Auto-scroll to bottom when new logs arrive
watch(
  () => midiState.logs.length,
  async () => {
    await nextTick();
    if (logsContainer.value) {
      logsContainer.value.scrollTop = logsContainer.value.scrollHeight;
    }
  }
);
</script>

<style scoped>
.floating-midi-monitor {
  position: fixed;
  width: 600px;
  max-width: 90vw;
  background-color: var(--bg-dark);
  border: 2px solid var(--bg-dark-secondary);
  border-radius: var(--border-radius-md);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  color: white;
}

.floating-midi-monitor__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-md);
  background-color: var(--bg-dark-secondary);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  cursor: move;
  user-select: none;
  border-radius: var(--border-radius-md) var(--border-radius-md) 0 0;
}

.floating-midi-monitor__header h3 {
  font-size: 14px;
  font-weight: bold;
  margin: 0;
  color: var(--text-secondary);
}

.btn--close {
  background-color: transparent;
  border: none;
  color: white;
  font-size: 18px;
  padding: 0;
  width: 24px;
  height: 24px;
  cursor: pointer;
  transition: var(--transition-fast);
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn--close:hover {
  color: #e74c3c;
  background-color: rgba(231, 76, 60, 0.1);
  border-radius: var(--border-radius-sm);
}

.floating-midi-monitor__content {
  padding: var(--spacing-md);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.floating-midi-monitor__actions {
  display: flex;
  justify-content: flex-end;
}

.btn--clear-logs {
  padding: 4px 8px;
  font-size: 11px;
  background-color: var(--bg-dark);
  border: 1px solid var(--bg-dark-secondary);
  cursor: pointer;
  transition: var(--transition-fast);
}

.btn--clear-logs:hover {
  background-color: #e74c3c;
  border-color: #c0392b;
}

.floating-midi-monitor__logs {
  max-height: 400px;
  min-height: 200px;
  overflow-y: auto;
  font-family: "Consolas", "Monaco", "Courier New", monospace;
  font-size: 11px;
  line-height: 1.4;
  background-color: #1a1a1a;
  border-radius: var(--border-radius-sm);
  padding: var(--spacing-sm);
}

.floating-midi-monitor__empty {
  color: var(--text-secondary);
  font-style: italic;
  text-align: center;
  padding: var(--spacing-lg);
}

.floating-midi-monitor__log {
  display: flex;
  gap: var(--spacing-sm);
  padding: 2px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.floating-midi-monitor__log:last-child {
  border-bottom: none;
}

.floating-midi-monitor__log-time {
  color: var(--text-secondary);
  min-width: 85px;
}

.floating-midi-monitor__log-type {
  font-weight: bold;
  min-width: 40px;
  text-align: center;
}

.floating-midi-monitor__log-type--in {
  color: #3498db;
}

.floating-midi-monitor__log-type--out {
  color: #9b59b6;
}

.floating-midi-monitor__log-type--info {
  color: #95a5a6;
}

.floating-midi-monitor__log-type--error {
  color: #e74c3c;
}

.floating-midi-monitor__log-message {
  color: white;
  flex: 1;
}
</style>
