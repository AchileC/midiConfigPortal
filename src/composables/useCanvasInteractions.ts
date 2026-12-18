import { ref, type Ref } from "vue";
import type { PlacedItem } from "@/types/config";
import { createZoomHandlers } from "./useCanvasZoom";
import { createSelectionHandlers } from "./useCanvasSelection";
import { createDragHandlers } from "./useCanvasDrag";
import { createResizeHandlers } from "./useCanvasResize";

type Helpers = {
  screenToWorld: (
    sx: number,
    sy: number,
    scale: number,
    offsetX: number,
    offsetY: number
  ) => { x: number; y: number };
  snapToGrid: (
    x: number,
    y: number,
    gridSize: number
  ) => { x: number; y: number };
  getComponentAtPosition: (
    items: PlacedItem[],
    x: number,
    y: number,
    gridSize: number
  ) => PlacedItem | null;
};

interface CanvasInteractionProps {
  placedItems: PlacedItem[];
  selectedItems: number[];
  currentMode: string;
  selectedComponent: PlacedItem | null;
}

export function useCanvasInteractions(options: {
  props: CanvasInteractionProps;
  emit: (event: string, ...args: unknown[]) => void;
  gridCanvasRef: Ref<HTMLCanvasElement | null>;
  gridSize: number;
  helpers: Helpers;
  sendMidiMessage: (c: PlacedItem) => void;
  handleComponentInteraction: (c: PlacedItem, wx: number, wy: number) => void;
  handleDragInteraction: (
    c: PlacedItem,
    world: { x: number; y: number }
  ) => void;
  clearRotaryDragState: (componentId?: number) => void;
  isPanMode?: Ref<boolean>;
}) {
  const {
    props,
    emit,
    gridCanvasRef,
    gridSize,
    helpers,
    sendMidiMessage,
    handleComponentInteraction,
    handleDragInteraction,
    clearRotaryDragState,
    isPanMode,
  } = options;

  const scale = ref(3);
  const offsetX = ref(0);
  const offsetY = ref(0);
  const isPanning = ref(false);
  const panOccurred = ref(false);

  let lastMouseX = 0;
  let lastMouseY = 0;

  const isLasso = ref(false);
  const lassoRect = ref<{ x: number; y: number; w: number; h: number } | null>(
    null
  );
  const justLassoed = ref(false);

  let dragTimeout: ReturnType<typeof setTimeout> | undefined = undefined;

  const { startLasso, updateLasso, endLasso } = createSelectionHandlers({
    props,
    emit,
    gridCanvasRef,
    gridSize,
    helpers,
    isLasso,
    lassoRect,
    justLassoed,
  });

  const {
    isDraggingComponent,
    draggedComponent,
    isDraggingMultiple,
    draggedItems,
    startComponentDrag: startDrag,
    onDragMove,
    onDragEnd,
  } = createDragHandlers({
    props,
    emit,
    gridCanvasRef,
    gridSize,
    helpers,
    scale,
    offsetX,
    offsetY,
    handleDragInteraction,
    clearRotaryDragState,
    panOccurred,
  });

  const {
    isResizing,
    resizingComponent,
    resizingPreview,
    pendingResize,
    detectResizeHandle,
    startPendingResize,
    checkPendingResize,
    onResizeMove,
    onResizeEnd,
  } = createResizeHandlers({
    props,
    emit,
    gridCanvasRef,
    gridSize,
    helpers,
    scale,
    offsetX,
    offsetY,
  });

  function startComponentDrag(
    component: PlacedItem,
    world: { x: number; y: number },
    screenX: number,
    screenY: number
  ) {
    startDrag(component, world, screenX, screenY);
    dragTimeout = setTimeout(
      () => {
        panOccurred.value = true;
      },
      props.currentMode === "run" ? 50 : 150
    );
  }

  function startPanning() {
    isPanning.value = true;
    panOccurred.value = false;
    if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "grabbing";
    dragTimeout = setTimeout(() => {
      panOccurred.value = true;
    }, 100);
  }

  const { handleWheel, zoomIn, zoomOut } = createZoomHandlers({
    gridCanvasRef,
    gridSize,
    helpers,
    props,
    scale,
    offsetX,
    offsetY,
  });

  const handleMouseDown = (e: MouseEvent) => {
    if (!gridCanvasRef.value) return;
    const rect = gridCanvasRef.value.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const world = helpers.screenToWorld(
      mouseX,
      mouseY,
      scale.value,
      offsetX.value,
      offsetY.value
    );

    lastMouseX = e.clientX;
    lastMouseY = e.clientY;

    if (
      (isPanMode && isPanMode.value && e.button === 0) ||
      e.button === 1 ||
      e.button === 2
    ) {
      startPanning();
      return;
    }

    const clickedComponent = helpers.getComponentAtPosition(
      props.placedItems,
      world.x,
      world.y,
      gridSize
    );

    if (props.currentMode === "run") {
      if (
        clickedComponent &&
        ["slider", "rotary"].includes(clickedComponent.type) &&
        e.button === 0
      ) {
        startComponentDrag(clickedComponent, world, mouseX, mouseY);
      }
      return;
    }

    if (clickedComponent && e.button === 0) {
      if (detectResizeHandle(clickedComponent, world.x, world.y)) {
        startPendingResize(clickedComponent, mouseX, mouseY, world);
        return;
      }
      startComponentDrag(clickedComponent, world, mouseX, mouseY);
    } else if (
      !clickedComponent &&
      e.button === 0 &&
      props.currentMode === "edit"
    ) {
      if (e.ctrlKey || e.metaKey) startLasso(world.x, world.y);
      else startPanning();
    } else if (!clickedComponent && e.button === 0 && props.currentMode === "run") {
      startPanning();
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!gridCanvasRef.value) return;
    const rect = gridCanvasRef.value.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (isDraggingMultiple.value || isDraggingComponent.value) {
      onDragMove(mouseX, mouseY);
      return;
    }

    if (checkPendingResize(e.clientX, e.clientY)) {
      return;
    }

    if (isResizing.value) {
      onResizeMove(mouseX, mouseY);
      return;
    }

    if (isPanning.value) {
      const deltaX = e.clientX - lastMouseX;
      const deltaY = e.clientY - lastMouseY;
      offsetX.value += deltaX / scale.value;
      offsetY.value += deltaY / scale.value;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      return;
    }

    if (isLasso.value) {
      const world = helpers.screenToWorld(
        mouseX,
        mouseY,
        scale.value,
        offsetX.value,
        offsetY.value
      );
      updateLasso(world.x, world.y);
    }
  };

  const handleMouseUp = () => {
    if (onDragEnd()) {
      return;
    }

    if (onResizeEnd()) {
      return;
    }

    if (isPanning.value) {
      isPanning.value = false;
      if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "grab";
      clearTimeout(dragTimeout);
      setTimeout(() => {
        panOccurred.value = false;
      }, 50);
      return;
    }

    if (isLasso.value) {
      endLasso();
    }
  };

  return {
    scale,
    offsetX,
    offsetY,
    isPanning,
    isPanMode,
    isLasso,
    lassoRect,
    isDraggingComponent,
    draggedComponent,
    isDraggingMultiple,
    draggedItems,
    isResizing,
    resizingComponent,
    resizingPreview,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleWheel,
    startComponentDrag,
    startPanning,
    startLasso,
    updateLasso,
    endLasso,
    justLassoed,
    zoomIn,
    zoomOut,
  };
}
