<template>
  <div
    class="canvas-container"
    role="application"
    aria-label="MIDI Configuration Canvas"
    @mouseenter="hover = true"
    @mouseleave="hover = false"
  >
    <canvas
      id="gridCanvas"
      ref="gridCanvas"
      tabindex="0"
      aria-label="MIDI Synthesizer Layout Canvas"
      :class="`mode-${currentMode}`"
      @click="handleCanvasClick"
      @drop="handleDrop"
      @dragover.prevent
      @wheel.prevent="onWheel"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @lostpointercapture="onPointerCancel"
      @contextmenu.prevent
    ></canvas>

    <!-- Non-blocking Empty State Onboarding -->
    <div
      v-if="
        placedItems.length === 0 &&
        !pendingPlacement &&
        (!pendingGroupPlacement || pendingGroupPlacement.length === 0)
      "
      class="canvas-empty-state"
    >
      <div class="canvas-empty-state__card">
        <h2 class="canvas-empty-state__title">Start your MIDI rack</h2>
        <p class="canvas-empty-state__desc">
          Load a ready-made synthesizer layout or pick a control from the
          sidebar to build your own MIDI surface.
        </p>
        <div class="canvas-empty-state__actions">
          <button
            type="button"
            class="btn btn--primary"
            @click="$emit('open-presets')"
          >
            <svg-icon type="mdi" :path="mdiBookshelf" :size="16" />
            <span>Load Synth Preset</span>
          </button>
          <button
            type="button"
            class="btn btn--surface"
            @click="$emit('quick-add', 'slider')"
          >
            <svg-icon type="mdi" :path="mdiTuneVariant" :size="16" />
            <span>Add First Slider</span>
          </button>
        </div>
      </div>
    </div>

    <div
      v-if="dropdownVisible"
      class="dropdown-overlay"
      :style="{ left: dropdownPos.x + 'px', top: dropdownPos.y + 'px' }"
    >
      <ul class="dropdown-list">
        <li
          v-for="(it, idx) in dropdownOptions"
          :key="idx"
          :class="{
            'dropdown-item--selected':
              dropdownComponent &&
              'selectedIndex' in dropdownComponent.config &&
              idx === dropdownComponent.config.selectedIndex,
          }"
          class="dropdown-item"
          @click="selectDropdownOption(idx)"
        >
          {{ it.label }}
        </li>
      </ul>
    </div>

    <div
      v-if="currentMode === 'edit' && !pendingPlacement && placedItems.length > 0"
      class="canvas-hint"
      :class="{ visible: hover }"
    >
      Ctrl + Click to multi-select · Space + Drag to pan · Del to remove
    </div>

    <div
      v-if="
        pendingPlacement ||
        (pendingGroupPlacement && pendingGroupPlacement.length > 0)
      "
      class="canvas-hint canvas-hint--placement visible"
    >
      {{
        pendingGroupPlacement && pendingGroupPlacement.length > 0
          ? `Click to place group (${pendingGroupPlacement.length} items)`
          : "Click on the grid to place component"
      }}
      · Esc to cancel
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick, computed } from "vue";
import { mdiBookshelf, mdiTuneVariant } from "@mdi/js";
import { useCanvasRenderer } from "@/composables/useCanvasRenderer";
import {
  screenToWorld as helperScreenToWorld,
  snapToGrid as helperSnapToGrid,
  getComponentAtPosition as helperGetComponentAtPosition,
} from "@/composables/useCanvasHelpers";
import { useMidiInteraction } from "@/composables/useMidiInteraction";
import { useComponentInteractions } from "@/composables/useComponentInteractions";
import { useCanvasInteractions } from "@/composables/useCanvasInteractions";
import { syncDesignWithCss } from "@/theme/designConstants";
import type { PlacedItem } from "@/types/config";
import type { RendererState } from "@/lib/canvasRenderer";

const props = defineProps<{
  placedItems: PlacedItem[];
  selectedComponent: PlacedItem | null;
  selectedItems: number[];
  currentMode: string;
  pendingPlacement?: PlacedItem | null;
  pendingGroupPlacement?: PlacedItem[];
  isPanMode?: boolean;
}>();

const emit = defineEmits([
  "componentClick",
  "drop",
  "update",
  "selection-set",
  "selection-toggle",
  "selection-clear",
  "place-pending",
  "cancel-pending",
  "delete-selected",
  "zoom-change",
  "open-presets",
  "quick-add",
]);

const hover = ref(false);
const gridCanvas = ref<HTMLCanvasElement | null>(null);

const dropdownVisible = ref(false);
const dropdownOptions = ref<{ label: string; value: number }[]>([]);
const dropdownPos = ref({ x: 0, y: 0 });
const dropdownComponent = ref<PlacedItem | null>(null);

const gridSize = 80;
let canvasWidth = 600;
let canvasHeight = 400;
let activePointerId: number | null = null;

const renderer = useCanvasRenderer();

const { flashedIds, sendMidiMessage, midiInHandler } = useMidiInteraction();

const componentInteractions = useComponentInteractions({
  sendMidiMessage,
  emit,
  gridSize,
});

const canvasHelpers = {
  screenToWorld: helperScreenToWorld,
  snapToGrid: helperSnapToGrid,
  getComponentAtPosition: helperGetComponentAtPosition,
};

const isPanModeRef = computed(() => props.isPanMode || false);

const canvasInteractions = useCanvasInteractions({
  props,
  emit: emit as (event: string, ...args: unknown[]) => void,
  gridCanvasRef: gridCanvas,
  gridSize,
  helpers: canvasHelpers,
  sendMidiMessage,
  handleComponentInteraction: componentInteractions.handleComponentInteraction,
  handleDragInteraction: componentInteractions.handleDragInteraction,
  clearRotaryDragState: componentInteractions.clearRotaryDragState,
  isPanMode: isPanModeRef,
});

const { isPanning, isDraggingComponent } = canvasInteractions;
const ghostPosition = ref<{ x: number; y: number } | null>(null);

watch(
  () => canvasInteractions.scale.value,
  (newScale) => {
    emit("zoom-change", newScale);
  },
  { immediate: true }
);

function buildRendererState(): RendererState {
  return {
    placedItems: props.placedItems,
    gridSize,
    canvasWidth,
    canvasHeight,
    scale: canvasInteractions.scale.value,
    offsetX: canvasInteractions.offsetX.value,
    offsetY: canvasInteractions.offsetY.value,
    currentMode: props.currentMode,
    selectedComponent: props.selectedComponent,
    selectedItems: props.selectedItems,
    isLasso: canvasInteractions.isLasso.value,
    lassoRect: canvasInteractions.lassoRect.value,
    isDraggingComponent: canvasInteractions.isDraggingComponent.value,
    draggedComponent: canvasInteractions.draggedComponent.value,
    isDraggingMultiple: canvasInteractions.isDraggingMultiple.value,
    draggedItems: canvasInteractions.draggedItems.value,
    isResizing: canvasInteractions.isResizing?.value || false,
    resizingComponent: canvasInteractions.resizingComponent?.value || null,
    resizingPreview: canvasInteractions.resizingPreview?.value || null,
    flashedIds,
    pendingPlacement: props.pendingPlacement || null,
    pendingGroupPlacement: props.pendingGroupPlacement || [],
    ghostPosition: ghostPosition.value,
  };
}

const debouncedDraw = () => {
  try {
    renderer.debouncedDraw(buildRendererState());
  } catch (e) {}
};

function onPointerDown(e: PointerEvent) {
  if (activePointerId !== null && activePointerId !== e.pointerId) return;
  activePointerId = e.pointerId;
  try {
    gridCanvas.value?.setPointerCapture(e.pointerId);
  } catch (err) {}
  try {
    canvasInteractions.handleMouseDown(e);
  } catch (err) {}
  debouncedDraw();
}

function onPointerMove(e: PointerEvent) {
  if (
    (props.pendingPlacement ||
      (props.pendingGroupPlacement &&
        props.pendingGroupPlacement.length > 0)) &&
    gridCanvas.value
  ) {
    const rect = gridCanvas.value.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const world = helperScreenToWorld(
      mouseX,
      mouseY,
      canvasInteractions.scale.value,
      canvasInteractions.offsetX.value,
      canvasInteractions.offsetY.value
    );
    const snapped = helperSnapToGrid(world.x, world.y, gridSize);
    ghostPosition.value = snapped;
  }
  if (activePointerId !== null && activePointerId !== e.pointerId) return;
  try {
    canvasInteractions.handleMouseMove(e);
  } catch (err) {}
  debouncedDraw();
}

function onPointerUp(e: PointerEvent) {
  if (activePointerId !== null && activePointerId !== e.pointerId) return;
  try {
    if (gridCanvas.value?.hasPointerCapture(e.pointerId)) {
      gridCanvas.value.releasePointerCapture(e.pointerId);
    }
  } catch (err) {}
  activePointerId = null;
  try {
    canvasInteractions.handleMouseUp();
  } catch (err) {}
  debouncedDraw();
}

function onPointerCancel(e: PointerEvent) {
  if (activePointerId !== null && activePointerId !== e.pointerId) return;
  activePointerId = null;
  try {
    canvasInteractions.handleMouseUp();
  } catch (err) {}
  debouncedDraw();
}

function onWheel(e: WheelEvent) {
  try {
    canvasInteractions.handleWheel(e);
  } catch (err) {}
  debouncedDraw();
}

function updateCanvasSize() {
  if (!gridCanvas.value) return;
  const container = gridCanvas.value.parentElement;
  if (!container) return;
  canvasWidth = container.clientWidth;
  canvasHeight = container.clientHeight;
  renderer.resize(canvasWidth, canvasHeight);
  debouncedDraw();
}

function fitToContent() {
  if (!props.placedItems || props.placedItems.length === 0) {
    canvasInteractions.scale.value = 1;
    canvasInteractions.offsetX.value = 50;
    canvasInteractions.offsetY.value = 50;
    debouncedDraw();
    return;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const item of props.placedItems) {
    const w = (item.config?.widthCells || 1) * gridSize;
    const h = (item.config?.heightCells || 1) * gridSize;
    if (item.x < minX) minX = item.x;
    if (item.y < minY) minY = item.y;
    if (item.x + w > maxX) maxX = item.x + w;
    if (item.y + h > maxY) maxY = item.y + h;
  }

  const contentW = Math.max(gridSize, maxX - minX);
  const contentH = Math.max(gridSize, maxY - minY);
  const padding = 48;
  const availW = Math.max(120, canvasWidth - padding * 2);
  const availH = Math.max(120, canvasHeight - padding * 2);

  const fitScale = Math.min(availW / contentW, availH / contentH, 1.5);
  const clampedScale = Math.max(0.25, Math.min(3, fitScale));
  canvasInteractions.scale.value = clampedScale;

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  canvasInteractions.offsetX.value = canvasWidth / (2 * clampedScale) - centerX;
  canvasInteractions.offsetY.value =
    canvasHeight / (2 * clampedScale) - centerY;
  debouncedDraw();
}

function handleCanvasClick(e: MouseEvent) {
  if (isPanning.value || isDraggingComponent.value) return;
  if (canvasInteractions.justLassoed && canvasInteractions.justLassoed.value) {
    canvasInteractions.justLassoed.value = false;
    return;
  }

  if (!gridCanvas.value) return;
  const rect = gridCanvas.value.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  const world = helperScreenToWorld(
    mouseX,
    mouseY,
    canvasInteractions.scale.value,
    canvasInteractions.offsetX.value,
    canvasInteractions.offsetY.value
  );

  if (
    props.pendingPlacement ||
    (props.pendingGroupPlacement && props.pendingGroupPlacement.length > 0)
  ) {
    const snapped = helperSnapToGrid(world.x, world.y, gridSize);
    emit("place-pending", snapped.x, snapped.y);
    ghostPosition.value = null;
    return;
  }

  const clickedItem = helperGetComponentAtPosition(
    props.placedItems,
    world.x,
    world.y,
    gridSize
  );

  if (
    dropdownVisible.value &&
    (!clickedItem ||
      clickedItem.config.id !== dropdownComponent.value?.config.id)
  ) {
    dropdownVisible.value = false;
    dropdownComponent.value = null;
  }

  if (props.currentMode === "run" && clickedItem) {
    const action = componentInteractions.handleComponentInteraction(
      clickedItem,
      world.x,
      world.y
    );

    if (action && action.type === "open-dropdown") {
      dropdownVisible.value = true;
      dropdownComponent.value = clickedItem;
      dropdownOptions.value =
        "items" in clickedItem.config && Array.isArray(clickedItem.config.items)
          ? clickedItem.config.items
          : [];

      const canvasRect = gridCanvas.value?.getBoundingClientRect();
      if (canvasRect) {
        const dropdownWidth = 200;
        const dropdownHeight =
          ("items" in clickedItem.config &&
          Array.isArray(clickedItem.config.items)
            ? clickedItem.config.items.length
            : 1) *
            34 +
          12;

        let posX = Math.round(mouseX);
        let posY = Math.round(mouseY + 8);

        if (posX + dropdownWidth > canvasRect.width) {
          posX = Math.max(0, canvasRect.width - dropdownWidth);
        }

        posX = Math.max(0, posX);

        if (posY + dropdownHeight > canvasRect.height) {
          posY = Math.max(0, mouseY - dropdownHeight - 8);
        }

        dropdownPos.value = { x: posX, y: posY };
      } else {
        dropdownPos.value = { x: Math.round(mouseX), y: Math.round(mouseY) };
      }
      return;
    }

    dropdownVisible.value = false;
    dropdownComponent.value = null;
    debouncedDraw();
    return;
  }

  if (props.currentMode === "edit") {
    if (
      canvasInteractions.isPanning.value ||
      canvasInteractions.isDraggingComponent.value
    )
      return;

    if (clickedItem) {
      if (e.ctrlKey || e.metaKey)
        emit("selection-toggle", clickedItem.config.id);
      else {
        emit("selection-set", [clickedItem.config.id]);
        emit("componentClick", clickedItem);
      }
    } else {
      if (!e.ctrlKey && !e.metaKey) emit("selection-clear");
    }
  }

  debouncedDraw();
}

function selectDropdownOption(index: number) {
  if (!dropdownComponent.value) return;
  const comp = dropdownComponent.value;
  if ("selectedIndex" in comp.config) {
    comp.config.selectedIndex = index;
  }
  try {
    sendMidiMessage(comp);
  } catch (err) {}
  emit("update");
  dropdownVisible.value = false;
  debouncedDraw();
}

function handleDrop(e: DragEvent) {
  if (props.currentMode !== "edit") {
    e.preventDefault();
    return;
  }
  e.preventDefault();
  const droppedType = e.dataTransfer?.getData("text/plain");
  if (!droppedType || !gridCanvas.value) return;
  const rect = gridCanvas.value.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;
  const world = helperScreenToWorld(
    mouseX,
    mouseY,
    canvasInteractions.scale.value,
    canvasInteractions.offsetX.value,
    canvasInteractions.offsetY.value
  );
  const snapped = helperSnapToGrid(world.x, world.y, gridSize);
  emit("drop", { type: droppedType, x: snapped.x, y: snapped.y });
  debouncedDraw();
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

function handleKeyDown(e: KeyboardEvent) {
  if (
    e.key === "Escape" &&
    (props.pendingPlacement ||
      (props.pendingGroupPlacement && props.pendingGroupPlacement.length > 0))
  ) {
    emit("cancel-pending");
    ghostPosition.value = null;
    e.preventDefault();
    return;
  }

  if (isEditableTarget(e.target)) return;
  if (props.currentMode !== "edit") return;

  if (
    (e.key === "Delete" || e.key === "Backspace") &&
    (props.selectedComponent || props.selectedItems.length > 0)
  ) {
    e.preventDefault();
    emit("delete-selected");
    return;
  }

  if (!props.selectedComponent) return;
  const comp = props.selectedComponent;
  if (comp.config && comp.config.locked) return;

  const step = gridSize;
  let moved = false;
  switch (e.key) {
    case "ArrowLeft":
      comp.x = comp.x - step;
      moved = true;
      break;
    case "ArrowRight":
      comp.x = comp.x + step;
      moved = true;
      break;
    case "ArrowUp":
      comp.y = comp.y - step;
      moved = true;
      break;
    case "ArrowDown":
      comp.y = comp.y + step;
      moved = true;
      break;
  }
  if (moved) {
    comp.x = Math.round(comp.x / gridSize) * gridSize;
    comp.y = Math.round(comp.y / gridSize) * gridSize;
    emit("update");
    debouncedDraw();
    e.preventDefault();
  }
}

watch(() => props.placedItems, debouncedDraw, { deep: true });
watch(() => props.selectedComponent, debouncedDraw);
watch(() => props.selectedItems, debouncedDraw, { deep: true });
watch(() => props.pendingPlacement, debouncedDraw, { deep: true });
watch(() => props.pendingGroupPlacement, debouncedDraw, { deep: true });
watch(
  () => props.currentMode,
  () => {
    nextTick(() => updateCanvasSize());
  }
);

const handleMidiIn = (e: Event) =>
  midiInHandler(e as CustomEvent<{ ccNumber?: number }>, props.placedItems);

onMounted(() => {
  syncDesignWithCss();
  if (gridCanvas.value) {
    renderer.init(gridCanvas.value);
  }
  updateCanvasSize();
  window.addEventListener("resize", updateCanvasSize);
  window.addEventListener("midi-in", handleMidiIn);
  window.addEventListener("keydown", handleKeyDown);

  if (props.placedItems.length > 0) {
    fitToContent();
  } else {
    canvasInteractions.scale.value = 1;
    canvasInteractions.offsetX.value = 50;
    canvasInteractions.offsetY.value = 50;
    debouncedDraw();
  }
});

onUnmounted(() => {
  window.removeEventListener("resize", updateCanvasSize);
  window.removeEventListener("keydown", handleKeyDown);
  window.removeEventListener("midi-in", handleMidiIn);
});

defineExpose({
  fitToContent,
  resetView: () => {
    fitToContent();
  },
  zoomIn: () => {
    canvasInteractions.zoomIn();
    debouncedDraw();
  },
  zoomOut: () => {
    canvasInteractions.zoomOut();
    debouncedDraw();
  },
  getZoomLevel: () => {
    return canvasInteractions.scale.value;
  },
});
</script>

<style scoped>
.canvas-container {
  position: relative;
}

.canvas-empty-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  pointer-events: none;
  z-index: 4;
}

.canvas-empty-state__card {
  pointer-events: auto;
  max-width: 420px;
  text-align: center;
  background: rgba(22, 28, 36, 0.92);
  border: 1px solid var(--border-medium);
  border-radius: var(--border-radius-xl);
  padding: 24px 28px;
  box-shadow: var(--shadow-lg);
}

.canvas-empty-state__title {
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
}

.canvas-empty-state__desc {
  margin: 0 0 18px 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--text-secondary);
}

.canvas-empty-state__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
}

.canvas-hint {
  position: absolute;
  bottom: 12px;
  right: 12px;
  background: rgba(17, 22, 29, 0.92);
  border: 1px solid var(--border-medium);
  color: var(--text-secondary);
  padding: 6px 10px;
  border-radius: var(--border-radius-md);
  font-size: 12px;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity var(--transition-fast), transform var(--transition-fast);
  pointer-events: none;
  z-index: 5;
}

.canvas-hint.visible {
  opacity: 1;
  transform: translateY(0);
}

.canvas-hint--placement {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--text-on-accent);
  font-weight: 600;
  top: 12px;
  left: 12px;
  right: auto;
  bottom: auto;
  transform: translateY(0);
  padding: 6px 12px;
}

.dropdown-overlay {
  position: absolute;
  z-index: 60;
  background: var(--bg-panel);
  border: 1px solid var(--border-medium);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-lg);
  min-width: 150px;
  max-width: 300px;
  overflow: hidden;
  color: var(--text-primary);
}

.dropdown-list {
  list-style: none;
  margin: 0;
  padding: 4px 0;
  max-height: 360px;
  overflow-y: auto;
}

.dropdown-item {
  padding: 8px 12px;
  cursor: pointer;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color var(--transition-fast);
}

.dropdown-item:hover {
  background: var(--bg-hover);
}

.dropdown-item--selected {
  font-weight: 600;
  color: var(--color-warning);
  background: rgba(245, 158, 11, 0.14);
}
</style>
