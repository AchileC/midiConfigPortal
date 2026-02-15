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
};

export function createZoomHandlers(params: {
  gridCanvasRef: Ref<HTMLCanvasElement | null>;
  gridSize: number;
  helpers: Helpers;
  props: {
    placedItems: PlacedItem[];
    selectedItems: number[];
    currentMode: string;
    selectedComponent: PlacedItem | null;
  };
  scale: Ref<number>;
  offsetX: Ref<number>;
  offsetY: Ref<number>;
}) {
  const { gridCanvasRef, helpers, scale, offsetX, offsetY } = params;

  const handleWheel = (e: WheelEvent) => {
    if (!gridCanvasRef.value) return;
    e.preventDefault();

    const rect = gridCanvasRef.value.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const worldUnderPointer = helpers.screenToWorld(
      mouseX,
      mouseY,
      scale.value,
      offsetX.value,
      offsetY.value
    );

    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.max(0.25, Math.min(3, scale.value * zoomFactor));

    if (newScale !== scale.value) {
      offsetX.value = mouseX / newScale - worldUnderPointer.x;
      offsetY.value = mouseY / newScale - worldUnderPointer.y;
      scale.value = newScale;
    }
  };

  const zoomIn = () => {
    const newScale = Math.min(3, scale.value * 1.2);
    if (newScale !== scale.value) {
      scale.value = newScale;
    }
  };

  const zoomOut = () => {
    const newScale = Math.max(0.25, scale.value / 1.2);
    if (newScale !== scale.value) {
      scale.value = newScale;
    }
  };

  return { handleWheel, zoomIn, zoomOut };
}
