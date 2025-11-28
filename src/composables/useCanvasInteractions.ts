import { ref, type Ref } from "vue";
import type { PlacedItem, ConfigItem } from "@/types/config";
import { createZoomHandlers } from "./useCanvasZoom";
import { createSelectionHandlers } from "./useCanvasSelection";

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
    isPanMode,
  } = options;

  const scale = ref(3);
  const offsetX = ref(0);
  const offsetY = ref(0);
  const isPanning = ref(false);
  let panOccurred = false;

  let lastMouseX = 0;
  let lastMouseY = 0;

  const isLasso = ref(false);
  const lassoRect = ref<{ x: number; y: number; w: number; h: number } | null>(
    null
  );
  const justLassoed = ref(false);

  const isDraggingComponent = ref(false);
  const draggedComponent = ref<PlacedItem | null>(null);
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  const isDraggingMultiple = ref(false);
  const draggedItems = ref<PlacedItem[]>([]);

  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartScreenX = 0;
  let dragStartScreenY = 0;
  let dragTimeout: ReturnType<typeof setTimeout> | undefined = undefined;
  let dragThresholdMet = false;
  const DRAG_THRESHOLD_PIXELS = 100;
  const isResizing = ref(false);
  const resizingComponent = ref<PlacedItem | null>(null);
  const pendingResize = ref<{
    component: PlacedItem | null;
    startScreenX: number;
    startScreenY: number;
    startWorld: { x: number; y: number } | null;
    original: { w: number; h: number };
  } | null>(null);
  let resizeStartWorld: { x: number; y: number } | null = null;
  let resizeOriginal = { w: 1, h: 1 };
  const resizingPreview = ref<{ w: number; h: number } | null>(null);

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

  function startComponentDrag(
    component: PlacedItem,
    world: { x: number; y: number }
  ) {
    if (component.config && component.config.locked) return;

    dragThresholdMet = false;

    if (
      props.selectedItems &&
      props.selectedItems.includes(component.config.id) &&
      props.selectedItems.length > 1
    ) {
      isDraggingMultiple.value = true;
      draggedItems.value = props.placedItems.filter((it: PlacedItem) =>
        props.selectedItems.includes(it.config.id)
      );
      for (const it of draggedItems.value) {
        (
          it as PlacedItem & { _dragOriginal?: { x: number; y: number } }
        )._dragOriginal = { x: it.x, y: it.y };
      }
      dragStartX = world.x;
      dragStartY = world.y;
      if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "grabbing";
      return;
    }

    isDraggingComponent.value = true;
    draggedComponent.value = component;
    (
      draggedComponent.value as PlacedItem & {
        _dragOriginal?: { x: number; y: number };
      }
    )._dragOriginal = {
      x: component.x,
      y: component.y,
    };
    dragStartX = world.x;
    dragStartY = world.y;
    if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "grabbing";

    dragTimeout = setTimeout(
      () => {
        panOccurred = true;
      },
      props.currentMode === "run" ? 50 : 150
    );
  }

  function startResize(component: PlacedItem, world: { x: number; y: number }) {
    if (component.config && component.config.locked) return;
    isResizing.value = true;
    resizingComponent.value = component;
    resizeStartWorld = { x: world.x, y: world.y };
    resizeOriginal = {
      w: (component.config && component.config.widthCells) || 1,
      h: (component.config && component.config.heightCells) || 1,
    };
    resizingPreview.value = { w: resizeOriginal.w, h: resizeOriginal.h };
    if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "nwse-resize";
  }

  function startPanning() {
    isPanning.value = true;
    panOccurred = false;
    if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "grabbing";
    dragTimeout = setTimeout(() => {
      panOccurred = true;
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
    dragStartX = world.x;
    dragStartY = world.y;
    dragStartScreenX = mouseX;
    dragStartScreenY = mouseY;

    if (isPanMode && isPanMode.value && e.button === 0) {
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
        startComponentDrag(clickedComponent, world);
      } else if (e.button === 1 || e.button === 2) {
        startPanning();
      }
    } else if (clickedComponent && e.button === 0) {
      const wCells =
        (clickedComponent.config && clickedComponent.config.widthCells) || 1;
      const hCells =
        (clickedComponent.config && clickedComponent.config.heightCells) || 1;
      const handleMinX = clickedComponent.x + (wCells - 1) * gridSize;
      const handleMinY = clickedComponent.y + (hCells - 1) * gridSize;
      const handleSizeScreen = Math.min(12, gridSize * 0.5);
      const handleSizeWorld = handleSizeScreen / scale.value;
      const handleOffsetScreen = 4;
      const handleOffsetWorld = handleOffsetScreen / scale.value;
      const handleMinXSmall =
        clickedComponent.x +
        wCells * gridSize -
        handleSizeWorld -
        handleOffsetWorld;
      const handleMinYSmall =
        clickedComponent.y +
        hCells * gridSize -
        handleSizeWorld -
        handleOffsetWorld;
      if (world.x >= handleMinXSmall && world.y >= handleMinYSmall) {
        pendingResize.value = {
          component: clickedComponent,
          startScreenX: mouseX,
          startScreenY: mouseY,
          startWorld: { x: world.x, y: world.y },
          original: {
            w:
              (clickedComponent.config && clickedComponent.config.widthCells) ||
              1,
            h:
              (clickedComponent.config &&
                clickedComponent.config.heightCells) ||
              1,
          },
        };
        resizingPreview.value = { ...pendingResize.value.original };
        return;
      }
      startComponentDrag(clickedComponent, world);
    } else if (e.button === 1 || e.button === 2) {
      startPanning();
    } else if (
      !clickedComponent &&
      e.button === 0 &&
      props.currentMode === "edit"
    ) {
      if (e.ctrlKey || e.metaKey) startLasso(world.x, world.y);
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (
      isDraggingMultiple.value &&
      draggedItems.value &&
      draggedItems.value.length
    ) {
      if (!gridCanvasRef.value) return;
      const rect = gridCanvasRef.value.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      if (!dragThresholdMet) {
        const distancePixels = Math.sqrt(
          Math.pow(mouseX - dragStartScreenX, 2) +
            Math.pow(mouseY - dragStartScreenY, 2)
        );

        if (distancePixels < DRAG_THRESHOLD_PIXELS) {
          return;
        }
        dragThresholdMet = true;
      }

      const deltaScreenX = mouseX - dragStartScreenX;
      const deltaScreenY = mouseY - dragStartScreenY;
      const deltaX = deltaScreenX / scale.value;
      const deltaY = deltaScreenY / scale.value;

      for (const item of draggedItems.value) {
        if (item.config && item.config.locked) continue;
        const itemWithDrag = item as PlacedItem & {
          _dragOriginal?: { x: number; y: number };
        };
        if (!itemWithDrag._dragOriginal) continue;
        const newX = itemWithDrag._dragOriginal.x + deltaX;
        const newY = itemWithDrag._dragOriginal.y + deltaY;
        const snapped = helpers.snapToGrid(newX, newY, gridSize);
        item.x = snapped.x;
        item.y = snapped.y;
      }
      return;
    }

    if (isDraggingComponent.value && draggedComponent.value) {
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

      if (
        props.currentMode === "run" &&
        ["slider", "rotary"].includes(draggedComponent.value.type)
      ) {
        handleDragInteraction(draggedComponent.value, world);
      } else if (props.currentMode === "edit") {
        if (!dragThresholdMet) {
          const distancePixels = Math.sqrt(
            Math.pow(mouseX - dragStartScreenX, 2) +
              Math.pow(mouseY - dragStartScreenY, 2)
          );

          if (distancePixels < DRAG_THRESHOLD_PIXELS) {
            return;
          }
          dragThresholdMet = true;
        }

        const deltaScreenX = mouseX - dragStartScreenX;
        const deltaScreenY = mouseY - dragStartScreenY;
        const deltaX = deltaScreenX / scale.value;
        const deltaY = deltaScreenY / scale.value;
        const draggedWithOrig = draggedComponent.value as PlacedItem & {
          _dragOriginal?: { x: number; y: number };
        };
        const orig = draggedWithOrig._dragOriginal;
        if (!orig) return;
        const newX = orig.x + deltaX;
        const newY = orig.y + deltaY;
        const snapped = helpers.snapToGrid(newX, newY, gridSize);
        draggedComponent.value.x = snapped.x;
        draggedComponent.value.y = snapped.y;
      }
      return;
    }

    if (pendingResize.value && !isResizing.value) {
      const dx = Math.abs(e.clientX - pendingResize.value.startScreenX);
      const dy = Math.abs(e.clientY - pendingResize.value.startScreenY);
      const moveThresh = 4;
      if (dx >= moveThresh || dy >= moveThresh) {
        isResizing.value = true;
        resizingComponent.value = pendingResize.value.component;
        resizeStartWorld = pendingResize.value.startWorld;
        resizeOriginal = { ...pendingResize.value.original };
        pendingResize.value = null;
        if (gridCanvasRef.value)
          gridCanvasRef.value.style.cursor = "nwse-resize";
      }
    }

    if (isResizing.value && resizingComponent.value) {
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
      const comp = resizingComponent.value;
      const relX = Math.max(0, world.x - comp.x);
      const relY = Math.max(0, world.y - comp.y);
      let newW = Math.max(1, Math.ceil(relX / gridSize));
      let newH = Math.max(1, Math.ceil(relY / gridSize));

      const others = props.placedItems.filter((it: PlacedItem) => it !== comp);

      let maxW = Infinity;
      for (const other of others) {
        const otherW = (other.config && other.config.widthCells) || 1;
        const otherH = (other.config && other.config.heightCells) || 1;
        const otherLeft = other.x;
        const otherRight = other.x + otherW * gridSize;
        const candidateTop = comp.y;
        const candidateBottom = comp.y + newH * gridSize;
        const otherTop = other.y;
        const otherBottom = other.y + otherH * gridSize;
        const verticalOverlap = !(
          otherBottom <= candidateTop || otherTop >= candidateBottom
        );
        if (verticalOverlap && otherLeft >= comp.x) {
          const allowed = Math.floor((otherLeft - comp.x) / gridSize);
          if (allowed < maxW) maxW = allowed;
        }
      }
      if (!isFinite(maxW)) maxW = Math.max(newW, 1e6);
      const allowedW = Math.max(
        1,
        Math.min(newW, Math.max(1, Math.floor(maxW)))
      );

      let maxH = Infinity;
      for (const other of others) {
        const otherW = (other.config && other.config.widthCells) || 1;
        const otherH = (other.config && other.config.heightCells) || 1;
        const otherLeft = other.x;
        const otherRight = other.x + otherW * gridSize;
        const otherTop = other.y;
        const otherBottom = other.y + otherH * gridSize;
        const candidateLeft = comp.x;
        const candidateRight = comp.x + allowedW * gridSize;
        const horizontalOverlap = !(
          otherRight <= candidateLeft || otherLeft >= candidateRight
        );
        if (horizontalOverlap && otherTop >= comp.y) {
          const allowed = Math.floor((otherTop - comp.y) / gridSize);
          if (allowed < maxH) maxH = allowed;
        }
      }
      if (!isFinite(maxH)) maxH = Math.max(newH, 1e6);
      const allowedH = Math.max(
        1,
        Math.min(newH, Math.max(1, Math.floor(maxH)))
      );

      resizingPreview.value = { w: allowedW, h: allowedH };
      return;
    }

    if (isPanning.value) {
      const deltaX = e.clientX - lastMouseX;
      const deltaY = e.clientY - lastMouseY;
      offsetX.value += deltaX / scale.value;
      offsetY.value += deltaY / scale.value;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }

    if (isLasso.value) {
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
      updateLasso(world.x, world.y);
    }
  };

  const handleMouseUp = () => {
    if (isDraggingMultiple.value) {
      for (const it of draggedItems.value) {
        delete (it as PlacedItem & { _dragOriginal?: { x: number; y: number } })
          ._dragOriginal;
      }
      isDraggingMultiple.value = false;
      draggedItems.value = [];
      dragThresholdMet = false;
      emit("update");
      if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "grab";
      clearTimeout(dragTimeout);
      setTimeout(() => {
        panOccurred = false;
      }, 50);
      return;
    }

    if (isDraggingComponent.value) {
      if (draggedComponent.value && props.currentMode === "edit") {
        const dc = draggedComponent.value as PlacedItem;

        const hasCollision = (item: PlacedItem) => {
          const itemW = (item.config && item.config.widthCells) || 1;
          const itemH = (item.config && item.config.heightCells) || 1;
          const dcW = (dc.config && dc.config.widthCells) || 1;
          const dcH = (dc.config && dc.config.heightCells) || 1;

          return !(
            dc.x + dcW * gridSize <= item.x ||
            dc.x >= item.x + itemW * gridSize ||
            dc.y + dcH * gridSize <= item.y ||
            dc.y >= item.y + itemH * gridSize
          );
        };

        const collided = props.placedItems.find(
          (it: PlacedItem) => it !== dc && hasCollision(it)
        );

        if (collided) {
          const draggedWithOrig = draggedComponent.value as PlacedItem & {
            _dragOriginal?: { x: number; y: number };
          };
          const orig = draggedWithOrig._dragOriginal;
          if (orig) {
            draggedComponent.value.x = orig.x;
            draggedComponent.value.y = orig.y;
          }
        }
        emit("update");
      }
      isDraggingComponent.value = false;
      if (
        draggedComponent.value &&
        (
          draggedComponent.value as PlacedItem & {
            _dragOriginal?: { x: number; y: number };
          }
        )._dragOriginal
      )
        delete (
          draggedComponent.value as PlacedItem & {
            _dragOriginal?: { x: number; y: number };
          }
        )._dragOriginal;
      draggedComponent.value = null;
      dragThresholdMet = false;
      if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "grab";
      clearTimeout(dragTimeout);
      setTimeout(() => {
        panOccurred = false;
      }, 50);
      return;
    }

    if (isResizing.value) {
      if (resizingComponent.value && resizingPreview.value) {
        if (!resizingComponent.value.config)
          resizingComponent.value.config = {} as unknown as ConfigItem;
        resizingComponent.value.config.widthCells = resizingPreview.value.w;
        resizingComponent.value.config.heightCells = resizingPreview.value.h;
        emit("update");
      }
      isResizing.value = false;
      resizingComponent.value = null;
      resizingPreview.value = null;
      if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "grab";
      return;
    }

    if (pendingResize.value) {
      pendingResize.value = null;
      resizingPreview.value = null;
    }

    if (isPanning.value) {
      isPanning.value = false;
      if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "grab";
      clearTimeout(dragTimeout);
      setTimeout(() => {
        panOccurred = false;
      }, 50);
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
