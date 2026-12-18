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

    <!-- Screen-reader live status for keyboard canvas operation -->
    <div class="sr-only" aria-live="polite" aria-atomic="true">
      {{ liveAnnouncement }}
    </div>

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
          sidebar to build your MIDI surface.
        </p>
        <div class="canvas-empty-state__actions">
          <button
            type="button"
            class="btn btn--primary"
            @click="$emit('open-presets')"
          >
            <svg-icon
              type="mdi"
              :path="mdiBookshelf"
              :size="16"
              aria-hidden="true"
            />
            <span>Load Synth Preset</span>
          </button>
          <button
            type="button"
            class="btn btn--surface"
            @click="$emit('quick-add', 'slider')"
          >
            <svg-icon
              type="mdi"
              :path="mdiTuneVariant"
              :size="16"
              aria-hidden="true"
            />
            <span>Add First Slider</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Minimal Live-Mode Fit & Zoom HUD -->
    <div
      v-if="currentMode === 'run' && placedItems.length > 0"
      class="run-mode-hud"
      aria-label="Live view zoom controls"
    >
      <button
        type="button"
        class="btn btn--surface run-mode-hud__btn"
        aria-label="Zoom out"
        title="Zoom out"
        @click="zoomOutAndDraw"
      >
        <svg-icon type="mdi" :path="mdiMinus" :size="15" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="btn btn--surface run-mode-hud__btn run-mode-hud__fit"
        aria-label="Fit synth rack to view"
        title="Fit rack to view"
        @click="fitToContent"
      >
        <svg-icon
          type="mdi"
          :path="mdiFitToScreenOutline"
          :size="15"
          aria-hidden="true"
        />
        <span>Fit</span>
      </button>
      <button
        type="button"
        class="btn btn--surface run-mode-hud__btn"
        aria-label="Zoom in"
        title="Zoom in"
        @click="zoomInAndDraw"
      >
        <svg-icon type="mdi" :path="mdiPlus" :size="15" aria-hidden="true" />
      </button>
    </div>

    <!-- Keyboard-accessible Run-mode Dropdown Overlay -->
    <div
      v-if="dropdownVisible"
      ref="dropdownMenuRef"
      class="dropdown-overlay"
      role="listbox"
      :aria-label="`${dropdownComponent?.config?.name || 'Dropdown'} options`"
      :style="{ left: dropdownPos.x + 'px', top: dropdownPos.y + 'px' }"
      @keydown="onDropdownKeydown"
    >
      <button
        v-for="(it, idx) in dropdownOptions"
        :key="idx"
        type="button"
        role="option"
        :aria-selected="
          dropdownComponent &&
          'selectedIndex' in dropdownComponent.config &&
          idx === dropdownComponent.config.selectedIndex
            ? 'true'
            : 'false'
        "
        :class="[
          'dropdown-item',
          {
            'dropdown-item--selected':
              dropdownComponent &&
              'selectedIndex' in dropdownComponent.config &&
              idx === dropdownComponent.config.selectedIndex,
          },
        ]"
        @click="selectDropdownOption(idx)"
      >
        {{ it.label }}
      </button>
    </div>

    <div
      v-if="
        currentMode === 'edit' && !pendingPlacement && placedItems.length > 0
      "
      class="canvas-hint"
      :class="{ visible: hover }"
    >
      Ctrl + Click to multi-select · Drag empty grid to pan · ? for shortcuts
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
import {
  mdiBookshelf,
  mdiTuneVariant,
  mdiPlus,
  mdiMinus,
  mdiFitToScreenOutline,
} from "@mdi/js";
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
const dropdownMenuRef = ref<HTMLElement | null>(null);
const liveAnnouncement = ref("");

const dropdownVisible = ref(false);
const dropdownOptions = ref<{ label: string; value: number }[]>([]);
const dropdownPos = ref({ x: 0, y: 0 });
const dropdownComponent = ref<PlacedItem | null>(null);

const gridSize = 80;
let canvasWidth = 600;
let canvasHeight = 400;
let lastResizeWidth = 0;

// Multi-pointer tracking for 2-finger pinch-zoom & pan
const activePointers = new Map<number, { x: number; y: number }>();
let isPinching = false;
let lastPinchDist = 0;
let lastPinchMid = { x: 0, y: 0 };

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

function getPinchMetrics() {
  const pts = Array.from(activePointers.values());
  const dx = pts[1].x - pts[0].x;
  const dy = pts[1].y - pts[0].y;
  return {
    dist: Math.hypot(dx, dy),
    mid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
  };
}

function onPointerDown(e: PointerEvent) {
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try {
    gridCanvas.value?.setPointerCapture(e.pointerId);
  } catch (err) {}

  if (activePointers.size === 2) {
    // Switch cleanly into 2-finger pinch-zoom + pan
    try {
      canvasInteractions.handleMouseUp();
    } catch (err) {}
    isPinching = true;
    const { dist, mid } = getPinchMetrics();
    lastPinchDist = dist;
    lastPinchMid = mid;
    return;
  }

  if (activePointers.size === 1) {
    try {
      canvasInteractions.handleMouseDown(e);
    } catch (err) {}
    debouncedDraw();
  }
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
    ghostPosition.value = helperSnapToGrid(world.x, world.y, gridSize);
  }

  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  if (isPinching && activePointers.size >= 2 && gridCanvas.value) {
    const { dist, mid } = getPinchMetrics();
    const rect = gridCanvas.value.getBoundingClientRect();
    const midCanvasX = mid.x - rect.left;
    const midCanvasY = mid.y - rect.top;

    // Pan by midpoint delta
    const panDx = mid.x - lastPinchMid.x;
    const panDy = mid.y - lastPinchMid.y;
    canvasInteractions.offsetX.value += panDx / canvasInteractions.scale.value;
    canvasInteractions.offsetY.value += panDy / canvasInteractions.scale.value;

    // Zoom around pinch midpoint
    if (lastPinchDist > 10 && dist > 10) {
      const worldBefore = helperScreenToWorld(
        midCanvasX,
        midCanvasY,
        canvasInteractions.scale.value,
        canvasInteractions.offsetX.value,
        canvasInteractions.offsetY.value
      );
      const nextScale = Math.max(
        0.25,
        Math.min(3, canvasInteractions.scale.value * (dist / lastPinchDist))
      );
      canvasInteractions.scale.value = nextScale;
      canvasInteractions.offsetX.value = midCanvasX / nextScale - worldBefore.x;
      canvasInteractions.offsetY.value = midCanvasY / nextScale - worldBefore.y;
    }

    lastPinchDist = dist;
    lastPinchMid = mid;
    debouncedDraw();
    return;
  }

  if (activePointers.size <= 1) {
    try {
      canvasInteractions.handleMouseMove(e);
    } catch (err) {}
    debouncedDraw();
  }
}

function onPointerUp(e: PointerEvent) {
  try {
    if (gridCanvas.value?.hasPointerCapture(e.pointerId)) {
      gridCanvas.value.releasePointerCapture(e.pointerId);
    }
  } catch (err) {}
  activePointers.delete(e.pointerId);

  if (isPinching) {
    if (activePointers.size < 2) {
      isPinching = false;
    }
    debouncedDraw();
    return;
  }

  try {
    canvasInteractions.handleMouseUp();
  } catch (err) {}
  debouncedDraw();
}

function onPointerCancel(e: PointerEvent) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) {
    isPinching = false;
  }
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

function updateCanvasSize(recenter = false) {
  if (!gridCanvas.value) return;
  const container = gridCanvas.value.parentElement;
  if (!container) return;
  const nextW = container.clientWidth;
  const nextH = container.clientHeight;
  const significantWidthChange = Math.abs(nextW - lastResizeWidth) > 120;
  canvasWidth = nextW;
  canvasHeight = nextH;
  lastResizeWidth = nextW;
  renderer.resize(canvasWidth, canvasHeight);
  if ((recenter || significantWidthChange) && props.placedItems.length > 0) {
    fitToContent();
  } else {
    debouncedDraw();
  }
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
  const padding = 44;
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

function zoomInAndDraw() {
  canvasInteractions.zoomIn();
  debouncedDraw();
}

function zoomOutAndDraw() {
  canvasInteractions.zoomOut();
  debouncedDraw();
}

async function openDropdownAt(clickedItem: PlacedItem, x: number, y: number) {
  dropdownVisible.value = true;
  dropdownComponent.value = clickedItem;
  dropdownOptions.value =
    "items" in clickedItem.config && Array.isArray(clickedItem.config.items)
      ? clickedItem.config.items
      : [];

  const canvasRect = gridCanvas.value?.getBoundingClientRect();
  if (canvasRect) {
    const dropdownWidth = 200;
    const dropdownHeight = dropdownOptions.value.length * 36 + 12;
    let posX = Math.max(
      0,
      Math.min(Math.round(x), canvasRect.width - dropdownWidth)
    );
    let posY = Math.round(y + 8);
    if (posY + dropdownHeight > canvasRect.height) {
      posY = Math.max(0, y - dropdownHeight - 8);
    }
    dropdownPos.value = { x: posX, y: posY };
  } else {
    dropdownPos.value = { x: Math.round(x), y: Math.round(y) };
  }

  await nextTick();
  const selectedBtn = dropdownMenuRef.value?.querySelector<HTMLButtonElement>(
    ".dropdown-item--selected, .dropdown-item"
  );
  selectedBtn?.focus();
}

function onDropdownKeydown(e: KeyboardEvent) {
  const buttons = Array.from(
    dropdownMenuRef.value?.querySelectorAll<HTMLButtonElement>(
      ".dropdown-item"
    ) || []
  );
  if (!buttons.length) return;
  const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);

  if (e.key === "Escape") {
    e.preventDefault();
    dropdownVisible.value = false;
    dropdownComponent.value = null;
    gridCanvas.value?.focus();
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    buttons[(idx + 1) % buttons.length]?.focus();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    buttons[(idx - 1 + buttons.length) % buttons.length]?.focus();
  }
}

function handleCanvasClick(e: MouseEvent) {
  if (isPanning.value || isDraggingComponent.value || isPinching) return;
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
      openDropdownAt(clickedItem, mouseX, mouseY);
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
  dropdownComponent.value = null;
  gridCanvas.value?.focus();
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

function cyclePlacedControl(direction: 1 | -1) {
  if (!props.placedItems.length) return;
  const currentIdx = props.selectedComponent
    ? props.placedItems.findIndex(
        (it) => it.config.id === props.selectedComponent?.config.id
      )
    : -1;
  const nextIdx =
    currentIdx === -1
      ? 0
      : (currentIdx + direction + props.placedItems.length) %
        props.placedItems.length;
  const target = props.placedItems[nextIdx];
  emit("selection-set", [target.config.id]);
  emit("componentClick", target);
  const val =
    "currentValue" in target.config
      ? `, value ${target.config.currentValue}`
      : "";
  liveAnnouncement.value = `Selected ${target.config.name || target.type} (${target.type}${val})`;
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

  // Cycle canvas controls with [ and ]
  if (e.key === "[" || e.key === "]") {
    e.preventDefault();
    cyclePlacedControl(e.key === "]" ? 1 : -1);
    return;
  }

  // Run mode keyboard operation for selected slider/rotary/toggle
  if (props.currentMode === "run" && props.selectedComponent) {
    const comp = props.selectedComponent;
    if (
      (comp.type === "slider" || comp.type === "rotary") &&
      (e.key === "ArrowUp" ||
        e.key === "ArrowRight" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft")
    ) {
      e.preventDefault();
      const cfg = comp.config as {
        min?: number;
        max?: number;
        currentValue?: number;
      };
      const delta =
        e.key === "ArrowUp" || e.key === "ArrowRight"
          ? e.shiftKey
            ? 10
            : 1
          : e.shiftKey
          ? -10
          : -1;
      const min = cfg.min ?? 0;
      const max = cfg.max ?? 127;
      cfg.currentValue = Math.max(
        min,
        Math.min(max, (cfg.currentValue ?? min) + delta)
      );
      try {
        sendMidiMessage(comp);
      } catch (err) {}
      liveAnnouncement.value = `${comp.config.name || comp.type}: ${cfg.currentValue}`;
      emit("update");
      debouncedDraw();
      return;
    }
  }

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
    nextTick(() => updateCanvasSize(true));
  }
);

const handleMidiIn = (e: Event) =>
  midiInHandler(e as CustomEvent<{ ccNumber?: number }>, props.placedItems);

const handleWindowResize = () => updateCanvasSize(false);

onMounted(() => {
  syncDesignWithCss();
  if (gridCanvas.value) {
    renderer.init(gridCanvas.value);
  }
  updateCanvasSize(false);
  window.addEventListener("resize", handleWindowResize);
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
  window.removeEventListener("resize", handleWindowResize);
  window.removeEventListener("keydown", handleKeyDown);
  window.removeEventListener("midi-in", handleMidiIn);
});

defineExpose({
  fitToContent,
  resetView: () => {
    fitToContent();
  },
  zoomIn: zoomInAndDraw,
  zoomOut: zoomOutAndDraw,
  getZoomLevel: () => canvasInteractions.scale.value,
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
  font-size: 21px;
  font-weight: 700;
  color: var(--text-primary);
}

.canvas-empty-state__desc {
  margin: 0 0 18px 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--text-secondary);
  text-wrap: pretty;
}

.canvas-empty-state__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
}

.run-mode-hud {
  position: absolute;
  bottom: 14px;
  right: 14px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px;
  background: rgba(22, 28, 36, 0.92);
  border: 1px solid var(--border-medium);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-md);
  z-index: 15;
}

.run-mode-hud__btn {
  padding: 6px 8px;
  min-width: 36px;
}

.run-mode-hud__fit {
  padding: 6px 10px;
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
  min-width: 160px;
  max-width: 300px;
  max-height: 360px;
  overflow-y: auto;
  padding: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dropdown-item {
  width: 100%;
  text-align: left;
  padding: 8px 12px;
  min-height: 34px;
  border: none;
  border-radius: var(--border-radius-sm);
  background: transparent;
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color var(--transition-fast);
}

.dropdown-item:hover,
.dropdown-item:focus-visible {
  background: var(--bg-hover);
}

.dropdown-item--selected {
  font-weight: 600;
  color: var(--color-warning);
  background: rgba(245, 158, 11, 0.14);
}
</style>
