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
  const { gridCanvasRef, helpers, props, gridSize, scale, offsetX, offsetY } =
    params;

  const handleWheel = (e: WheelEvent) => {
    if (!gridCanvasRef.value) return;
    const rect = gridCanvasRef.value.getBoundingClientRect();
    const mouseX = (e as WheelEvent).clientX - rect.left;
    const mouseY = (e as WheelEvent).clientY - rect.top;

    let zoomCenterX: number, zoomCenterY: number;

    if (props.selectedComponent && props.currentMode === "edit") {
      const componentCenterWorldX = props.selectedComponent.x + gridSize / 2;
      const componentCenterWorldY = props.selectedComponent.y + gridSize / 2;
      const componentCenterScreenX =
        (componentCenterWorldX + offsetX.value) * scale.value;
      const componentCenterScreenY =
        (componentCenterWorldY + offsetY.value) * scale.value;

      const distanceToComponent = Math.sqrt(
        Math.pow(mouseX - componentCenterScreenX, 2) +
          Math.pow(mouseY - componentCenterScreenY, 2)
      );
      if (distanceToComponent < 100) {
        const world = helpers.screenToWorld(
          mouseX,
          mouseY,
          scale.value,
          offsetX.value,
          offsetY.value
        );
        zoomCenterX = world.x;
        zoomCenterY = world.y;
      } else {
        zoomCenterX = componentCenterWorldX;
        zoomCenterY = componentCenterWorldY;
      }
    } else {
      const world = helpers.screenToWorld(
        mouseX,
        mouseY,
        scale.value,
        offsetX.value,
        offsetY.value
      );
      zoomCenterX = world.x;
      zoomCenterY = world.y;
    }

    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.max(0.25, Math.min(3, scale.value * zoomFactor));

    if (newScale !== scale.value) {
      const scaleRatio = newScale / scale.value;
      offsetX.value = zoomCenterX - (zoomCenterX - offsetX.value) * scaleRatio;
      offsetY.value = zoomCenterY - (zoomCenterY - offsetY.value) * scaleRatio;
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
