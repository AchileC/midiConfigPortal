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
      :class="`mode-${currentMode}`"
      @click="handleCanvasClick"
      @drop="handleDrop"
      @dragover.prevent
      @wheel.prevent="onWheel"
      @mousedown="onMouseDown"
      @mousemove="onMouseMove"
      @mouseup="onMouseUp"
      @contextmenu.prevent
    ></canvas>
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
      v-if="currentMode === 'edit' && !pendingPlacement"
      class="canvas-hint"
      :class="{ visible: hover }"
    >
      Ctrl + Click to Select | Space + Click to Browse
    </div>
    <div
      v-if="
        pendingPlacement ||
        (pendingGroupPlacement && pendingGroupPlacement.length > 0)
      "
      class="canvas-hint canvas-hint--placement"
      :class="{ visible: true }"
    >
      {{
        pendingGroupPlacement && pendingGroupPlacement.length > 0
          ? `Click to place group (${pendingGroupPlacement.length} items)`
          : "Click to place item"
      }}
      • Esc to cancel
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick, computed } from "vue";
import { getAdjustedValue } from "@/lib/canvasDrawUtils";
import { useCanvasRenderer } from "@/composables/useCanvasRenderer";
import {
  screenToWorld as helperScreenToWorld,
  snapToGrid as helperSnapToGrid,
  getComponentAtPosition as helperGetComponentAtPosition,
} from "@/composables/useCanvasHelpers";
import { useMidi } from "@/composables/useMidi";
import { useMidiInteraction } from "@/composables/useMidiInteraction";
import { useComponentInteractions } from "@/composables/useComponentInteractions";
import { useCanvasInteractions } from "@/composables/useCanvasInteractions";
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
]);
const { midiState, sendControlChange } = useMidi();

const hover = ref(false);

const gridCanvas = ref<HTMLCanvasElement | null>(null);

const dropdownVisible = ref(false);
const dropdownOptions = ref<any[]>([]);
const dropdownPos = ref({ x: 0, y: 0 });
const dropdownComponent = ref<PlacedItem | null>(null);

const gridSize = 80;
let canvasWidth = 600;
let canvasHeight = 400;

const renderer = useCanvasRenderer();

const { flashedIds, sendMidiMessage, midiInHandler, flashComponentByCC } =
  useMidiInteraction();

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
  isPanMode: isPanModeRef,
});

const { isPanning, isDraggingComponent } = canvasInteractions;

const ghostPosition = ref<{ x: number; y: number } | null>(null);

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

function onMouseDown(e: MouseEvent) {
  try {
    canvasInteractions.handleMouseDown(e);
  } catch (err) {}
  debouncedDraw();
}

function onMouseMove(e: MouseEvent) {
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
  try {
    canvasInteractions.handleMouseMove(e);
  } catch (err) {}
  debouncedDraw();
}

function onMouseUp(e: MouseEvent) {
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

      // Calculate dropdown position to prevent overflow
      const canvasRect = gridCanvas.value?.getBoundingClientRect();
      if (canvasRect) {
        const dropdownWidth = 200; // Estimated dropdown width
        const dropdownHeight =
          ("items" in clickedItem.config &&
          Array.isArray(clickedItem.config.items)
            ? clickedItem.config.items.length
            : 1) *
            32 +
          12; // Estimated height

        let posX = Math.round(mouseX);
        let posY = Math.round(mouseY + 8); // Slight offset below cursor

        // Prevent right overflow
        if (posX + dropdownWidth > canvasRect.width) {
          posX = Math.max(0, canvasRect.width - dropdownWidth);
        }

        // Prevent left overflow
        posX = Math.max(0, posX);

        // Prevent bottom overflow
        if (posY + dropdownHeight > canvasRect.height) {
          posY = Math.max(0, mouseY - dropdownHeight - 8); // Show above cursor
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
      if (e.ctrlKey) emit("selection-toggle", clickedItem.config.id);
      else {
        emit("selection-set", [clickedItem.config.id]);
        emit("componentClick", clickedItem);
      }
    } else {
      if (!e.ctrlKey) emit("selection-clear");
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

  if (!props.selectedComponent || props.currentMode !== "edit") return;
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
    case "Delete":
      emit("componentClick", null);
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

onMounted(() => {
  if (gridCanvas.value) {
    renderer.init(gridCanvas.value);
  }
  updateCanvasSize();
  window.addEventListener("resize", updateCanvasSize);

  canvasInteractions.offsetX.value = 50;
  canvasInteractions.offsetY.value = 50;
  debouncedDraw();

  const midiIn = (e: any) => midiInHandler(e, props.placedItems);
  window.addEventListener("midi-in", midiIn);
  window.addEventListener("keydown", handleKeyDown);

  onUnmounted(() => {
    window.removeEventListener("resize", updateCanvasSize);
    window.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("midi-in", midiIn);
  });
});

defineExpose({
  resetView: () => {
    canvasInteractions.scale.value = 1;
    canvasInteractions.offsetX.value = 50;
    canvasInteractions.offsetY.value = 50;
    debouncedDraw();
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
.canvas-hint {
  position: absolute;
  bottom: 8px;
  right: 8px;
  background: rgba(0, 0, 0, 0.72);
  color: #fff;
  padding: 6px 8px;
  border-radius: 6px;
  font-size: 12px;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.15s ease, transform 0.15s ease;
  pointer-events: none;
  z-index: 5;
}
.canvas-hint.visible {
  opacity: 1;
  transform: translateY(0);
}

.canvas-hint--placement {
  background: rgba(0, 123, 255, 0.9);
  font-weight: 500;
  bottom: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 10px 16px;
  font-size: 14px;
}

.canvas-hint--placement.visible {
  opacity: 1;
  transform: translate(-50%, -50%);
}

.dropdown-overlay {
  position: absolute;
  z-index: 60;
  background: white;
  border: 1px solid #ddd;
  border-radius: 6px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
  min-width: 140px;
  max-width: 300px;
  overflow: hidden;
}
.dropdown-list {
  list-style: none;
  margin: 0;
  padding: 6px 0;
  max-height: 400px;
  overflow-y: auto;
}
.dropdown-item {
  padding: 6px 12px;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background 0.1s ease;
}
.dropdown-item:hover {
  background: #f4f6f8;
}
.dropdown-item--selected {
  font-weight: 600;
  background: #eef7ff;
}
</style>
