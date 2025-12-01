import { ref, type Ref } from "vue";
import type { PlacedItem, ConfigItem } from "@/types/config";

type Helpers = {
  screenToWorld: (
    sx: number,
    sy: number,
    scale: number,
    offsetX: number,
    offsetY: number
  ) => { x: number; y: number };
};

interface CanvasResizeProps {
  placedItems: PlacedItem[];
}

export function createResizeHandlers(params: {
  props: CanvasResizeProps;
  emit: (event: string, ...args: unknown[]) => void;
  gridCanvasRef: Ref<HTMLCanvasElement | null>;
  gridSize: number;
  helpers: Helpers;
  scale: Ref<number>;
  offsetX: Ref<number>;
  offsetY: Ref<number>;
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
  } = params;

  const isResizing = ref(false);
  const resizingComponent = ref<PlacedItem | null>(null);
  const pendingResize = ref<{
    component: PlacedItem | null;
    startScreenX: number;
    startScreenY: number;
    startWorld: { x: number; y: number } | null;
    original: { w: number; h: number };
  } | null>(null);
  const resizingPreview = ref<{ w: number; h: number } | null>(null);

  let resizeStartWorld: { x: number; y: number } | null = null;
  let resizeOriginal = { w: 1, h: 1 };

  function detectResizeHandle(
    component: PlacedItem,
    worldX: number,
    worldY: number
  ): boolean {
    const wCells = (component.config && component.config.widthCells) || 1;
    const hCells = (component.config && component.config.heightCells) || 1;
    const handleSizeScreen = Math.min(12, gridSize * 0.5);
    const handleSizeWorld = handleSizeScreen / scale.value;
    const handleOffsetScreen = 4;
    const handleOffsetWorld = handleOffsetScreen / scale.value;
    const handleMinXSmall =
      component.x + wCells * gridSize - handleSizeWorld - handleOffsetWorld;
    const handleMinYSmall =
      component.y + hCells * gridSize - handleSizeWorld - handleOffsetWorld;

    return worldX >= handleMinXSmall && worldY >= handleMinYSmall;
  }

  function startPendingResize(
    component: PlacedItem,
    screenX: number,
    screenY: number,
    world: { x: number; y: number }
  ) {
    if (component.config && component.config.locked) return false;

    pendingResize.value = {
      component: component,
      startScreenX: screenX,
      startScreenY: screenY,
      startWorld: { x: world.x, y: world.y },
      original: {
        w: (component.config && component.config.widthCells) || 1,
        h: (component.config && component.config.heightCells) || 1,
      },
    };
    resizingPreview.value = { ...pendingResize.value.original };
    return true;
  }

  function checkPendingResize(clientX: number, clientY: number): boolean {
    if (!pendingResize.value || isResizing.value) return false;

    const dx = Math.abs(clientX - pendingResize.value.startScreenX);
    const dy = Math.abs(clientY - pendingResize.value.startScreenY);
    const moveThresh = 4;

    if (dx >= moveThresh || dy >= moveThresh) {
      isResizing.value = true;
      resizingComponent.value = pendingResize.value.component;
      resizeStartWorld = pendingResize.value.startWorld;
      resizeOriginal = { ...pendingResize.value.original };
      pendingResize.value = null;
      if (gridCanvasRef.value) gridCanvasRef.value.style.cursor = "nwse-resize";
      return true;
    }

    return false;
  }

  function onResizeMove(mouseX: number, mouseY: number) {
    if (!isResizing.value || !resizingComponent.value) return;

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
    const allowedW = Math.max(1, Math.min(newW, Math.max(1, Math.floor(maxW))));

    let maxH = Infinity;
    for (const other of others) {
      const otherW = (other.config && other.config.widthCells) || 1;
      const otherH = (other.config && other.config.heightCells) || 1;
      const otherTop = other.y;
      const candidateLeft = comp.x;
      const candidateRight = comp.x + allowedW * gridSize;
      const otherLeft = other.x;
      const otherRight = other.x + otherW * gridSize;
      const horizontalOverlap = !(
        otherRight <= candidateLeft || otherLeft >= candidateRight
      );
      if (horizontalOverlap && otherTop >= comp.y) {
        const allowed = Math.floor((otherTop - comp.y) / gridSize);
        if (allowed < maxH) maxH = allowed;
      }
    }
    if (!isFinite(maxH)) maxH = Math.max(newH, 1e6);
    const allowedH = Math.max(1, Math.min(newH, Math.max(1, Math.floor(maxH))));

    resizingPreview.value = { w: allowedW, h: allowedH };
  }

  function onResizeEnd(): boolean {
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
      return true;
    }

    if (pendingResize.value) {
      pendingResize.value = null;
      resizingPreview.value = null;
      return true;
    }

    return false;
  }

  return {
    isResizing,
    resizingComponent,
    resizingPreview,
    pendingResize,
    detectResizeHandle,
    startPendingResize,
    checkPendingResize,
    onResizeMove,
    onResizeEnd,
  };
}
