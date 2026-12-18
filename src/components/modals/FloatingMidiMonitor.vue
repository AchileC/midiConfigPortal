<template>
  <div
    v-if="isVisible"
    ref="floatingWindow"
    class="floating-midi-monitor"
    role="dialog"
    aria-label="MIDI Monitor"
    :style="windowStyle"
  >
    <div
      class="floating-midi-monitor__header"
      @pointerdown="startDrag"
      @pointermove="onDrag"
      @pointerup="stopDrag"
      @pointercancel="stopDrag"
    >
      <h3>MIDI Monitor</h3>
      <button
        type="button"
        class="btn--monitor-close"
        title="Close (Esc)"
        aria-label="Close MIDI Monitor"
        @click="$emit('close')"
      >
        <svg-icon type="mdi" :path="mdiClose" :size="18" />
      </button>
    </div>

    <div class="floating-midi-monitor__content">
      <div class="floating-midi-monitor__actions">
        <span class="floating-midi-monitor__count"
          >{{ logs.length }} messages</span
        >
        <button type="button" class="btn btn--surface btn--sm" @click="clearLogs">
          Clear
        </button>
      </div>
      <div ref="logsContainer" class="floating-midi-monitor__logs">
        <div v-if="logs.length === 0" class="floating-midi-monitor__empty">
          No MIDI messages yet. Move a control or tweak your hardware synth.
        </div>
        <div
          v-for="(log, index) in logs"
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
import { ref, computed, nextTick, watch, onMounted, onUnmounted } from "vue";
import { useMidiLogger } from "@/stores/useMidiLogger";
import { mdiClose } from "@mdi/js";

const props = defineProps({
  isVisible: { type: Boolean, default: false },
});

const emit = defineEmits(["close"]);

const { logs, clearLogs } = useMidiLogger();

const floatingWindow = ref<HTMLElement | null>(null);
const logsContainer = ref<HTMLElement | null>(null);
const position = ref({ x: 32, y: 76 });
const isDragging = ref(false);
const dragOffset = ref({ x: 0, y: 0 });
let activePointerId: number | null = null;

function clampPosition(x: number, y: number) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rect = floatingWindow.value?.getBoundingClientRect();
  const w = rect?.width || Math.min(540, vw - 24);
  const h = rect?.height || 320;
  return {
    x: Math.max(12, Math.min(x, Math.max(12, vw - w - 12))),
    y: Math.max(12, Math.min(y, Math.max(12, vh - Math.min(h, 120) - 12))),
  };
}

const windowStyle = computed(() => ({
  left: `${position.value.x}px`,
  top: `${position.value.y}px`,
}));

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 1,
  });
}

function startDrag(e: PointerEvent) {
  if ((e.target as HTMLElement)?.closest("button")) return;
  isDragging.value = true;
  activePointerId = e.pointerId;
  try {
    (e.currentTarget as HTMLElement)?.setPointerCapture(e.pointerId);
  } catch (err) {}
  dragOffset.value = {
    x: e.clientX - position.value.x,
    y: e.clientY - position.value.y,
  };
}

function onDrag(e: PointerEvent) {
  if (!isDragging.value || activePointerId !== e.pointerId) return;
  position.value = clampPosition(
    e.clientX - dragOffset.value.x,
    e.clientY - dragOffset.value.y
  );
}

function stopDrag(e: PointerEvent) {
  if (activePointerId !== null && activePointerId !== e.pointerId) return;
  isDragging.value = false;
  activePointerId = null;
}

function onKeydown(e: KeyboardEvent) {
  if (props.isVisible && e.key === "Escape") {
    emit("close");
  }
}

function onResize() {
  if (props.isVisible) {
    position.value = clampPosition(position.value.x, position.value.y);
  }
}

watch(
  () => props.isVisible,
  async (visible) => {
    if (visible) {
      await nextTick();
      position.value = clampPosition(position.value.x, position.value.y);
    }
  }
);

watch(
  () => logs.length,
  async () => {
    await nextTick();
    if (logsContainer.value) {
      logsContainer.value.scrollTop = logsContainer.value.scrollHeight;
    }
  }
);

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
  window.addEventListener("resize", onResize);
});

onUnmounted(() => {
  window.removeEventListener("keydown", onKeydown);
  window.removeEventListener("resize", onResize);
});
</script>

<style scoped>
.floating-midi-monitor {
  position: fixed;
  width: min(560px, calc(100vw - 24px));
  background-color: var(--bg-panel);
  border: 1px solid var(--border-medium);
  border-radius: var(--border-radius-xl);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.65);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  color: var(--text-primary);
}

.floating-midi-monitor__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  background-color: var(--bg-secondary);
  border-bottom: 1px solid var(--border-light);
  cursor: move;
  user-select: none;
  touch-action: none;
  border-radius: var(--border-radius-xl) var(--border-radius-xl) 0 0;
}

.floating-midi-monitor__header h3 {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  margin: 0;
  color: var(--text-primary);
}

.btn--monitor-close {
  background-color: transparent;
  border: 1px solid transparent;
  color: var(--text-secondary);
  width: 32px;
  height: 32px;
  border-radius: var(--border-radius-md);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: var(--transition-fast);
}

.btn--monitor-close:hover {
  color: #ffffff;
  background-color: rgba(220, 38, 38, 0.25);
  border-color: rgba(220, 38, 38, 0.5);
}

.floating-midi-monitor__content {
  padding: 12px 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.floating-midi-monitor__actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.floating-midi-monitor__count {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-secondary);
}

.btn--sm {
  min-height: 30px;
  padding: 4px 10px;
  font-size: 12px;
}

.floating-midi-monitor__logs {
  max-height: 360px;
  min-height: 180px;
  overflow-y: auto;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  line-height: 1.45;
  background-color: var(--bg-recessed);
  border: 1px solid var(--border-light);
  border-radius: var(--border-radius-md);
  padding: 10px;
}

.floating-midi-monitor__empty {
  color: var(--text-secondary);
  text-align: center;
  padding: 28px 12px;
  font-family: var(--font-sans);
  font-size: 13px;
}

.floating-midi-monitor__log {
  display: flex;
  gap: 10px;
  padding: 3px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
}

.floating-midi-monitor__log:last-child {
  border-bottom: none;
}

.floating-midi-monitor__log-time {
  color: var(--text-muted);
  min-width: 78px;
}

.floating-midi-monitor__log-type {
  font-weight: 700;
  min-width: 42px;
}

.floating-midi-monitor__log-type--in {
  color: var(--color-primary);
}

.floating-midi-monitor__log-type--out {
  color: var(--color-warning);
}

.floating-midi-monitor__log-type--info {
  color: var(--text-secondary);
}

.floating-midi-monitor__log-type--error {
  color: #f87171;
}

.floating-midi-monitor__log-message {
  color: var(--text-primary);
  flex: 1;
}
</style>
