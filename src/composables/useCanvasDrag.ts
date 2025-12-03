import { ref, type Ref } from "vue";
import type { PlacedItem } from "@/types/config";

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
};

interface CanvasDragProps {
  placedItems: PlacedItem[];
  selectedItems: number[];
  currentMode: string;
}

export function createDragHandlers(params: {
  props: CanvasDragProps;
  emit: (event: string, ...args: unknown[]) => void;
  gridCanvasRef: Ref<HTMLCanvasElement | null>;
  gridSize: number;
  helpers: Helpers;
  scale: Ref<number>;
  offsetX: Ref<number>;
  offsetY: Ref<number>;
  handleDragInteraction: (
    c: PlacedItem,
    world: { x: number; y: number }
  ) => void;
  clearRotaryDragState: (componentId?: number) => void;
  panOccurred: { value: boolean };
}) {
  const {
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
  } = params;

  const isDraggingComponent = ref(false);
  const draggedComponent = ref<PlacedItem | null>(null);
  const isDraggingMultiple = ref(false);
  const draggedItems = ref<PlacedItem[]>([]);

  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartScreenX = 0;
  let dragStartScreenY = 0;
  let dragTimeout: ReturnType<typeof setTimeout> | undefined = undefined;
  let dragThresholdMet = false;

  const DRAG_THRESHOLD_PIXELS = 100;

  function startComponentDrag(
    component: PlacedItem,
    world: { x: number; y: number },
    screenX: number,
    screenY: number
  ) {
    if (component.config && component.config.locked) return;

    dragThresholdMet = false;
    dragStartX = world.x;
    dragStartY = world.y;
    dragStartScreenX = screenX;
    dragStartScreenY = screenY;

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
    if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "grabbing";

    dragTimeout = setTimeout(
      () => {
        panOccurred.value = true;
      },
      props.currentMode === "run" ? 50 : 150
    );
  }

  function onDragMove(mouseX: number, mouseY: number) {
    if (
      isDraggingMultiple.value &&
      draggedItems.value &&
      draggedItems.value.length
    ) {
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
    }
  }

  function onDragEnd() {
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
        panOccurred.value = false;
      }, 50);
      return true;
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

      if (draggedComponent.value && draggedComponent.value.type === "rotary") {
        clearRotaryDragState(draggedComponent.value.config.id);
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
        panOccurred.value = false;
      }, 50);
      return true;
    }

    return false;
  }

  return {
    isDraggingComponent,
    draggedComponent,
    isDraggingMultiple,
    draggedItems,
    startComponentDrag,
    onDragMove,
    onDragEnd,
  };
}
