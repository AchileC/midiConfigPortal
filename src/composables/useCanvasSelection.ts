import { type Ref } from "vue";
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

export function createSelectionHandlers(params: {
  props: {
    placedItems: PlacedItem[];
    selectedItems: number[];
    currentMode: string;
    selectedComponent: PlacedItem | null;
  };
  emit: (event: string, ...args: unknown[]) => void;
  gridCanvasRef: Ref<HTMLCanvasElement | null>;
  gridSize: number;
  helpers: Helpers;
  isLasso: Ref<boolean>;
  lassoRect: Ref<{ x: number; y: number; w: number; h: number } | null>;
  justLassoed: Ref<boolean>;
}) {
  const {
    props,
    emit,
    gridCanvasRef,
    gridSize,
    helpers,
    isLasso,
    lassoRect,
    justLassoed,
  } = params;

  let lassoStart: { x: number; y: number } | null = null;

  function startLasso(worldX: number, worldY: number) {
    isLasso.value = true;
    lassoStart = { x: worldX, y: worldY };
    lassoRect.value = { x: worldX, y: worldY, w: 0, h: 0 };
  }

  function updateLasso(worldX: number, worldY: number) {
    if (!isLasso.value || !lassoStart) return;
    const x = Math.min(lassoStart.x, worldX);
    const y = Math.min(lassoStart.y, worldY);
    const w = Math.abs(worldX - lassoStart.x);
    const h = Math.abs(worldY - lassoStart.y);
    lassoRect.value = { x, y, w, h };
  }

  function endLasso() {
    if (!isLasso.value || !lassoRect.value) return;
    const selected: number[] = [];
    for (const it of props.placedItems) {
      const cx = it.x + gridSize / 2;
      const cy = it.y + gridSize / 2;
      if (
        cx >= lassoRect.value.x &&
        cx <= lassoRect.value.x + lassoRect.value.w &&
        cy >= lassoRect.value.y &&
        cy <= lassoRect.value.y + lassoRect.value.h
      ) {
        selected.push(it.config.id);
      }
    }
    emit("selection-set", selected);
    isLasso.value = false;
    lassoStart = null;
    lassoRect.value = null;
    justLassoed.value = true;
    setTimeout(() => {
      justLassoed.value = false;
    }, 100);
  }

  return { startLasso, updateLasso, endLasso };
}
