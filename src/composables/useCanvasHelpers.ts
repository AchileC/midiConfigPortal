import type { PlacedItem } from "@/types/config";

export function screenToWorld(
  screenX: number,
  screenY: number,
  scale: number,
  offsetX: number,
  offsetY: number
) {
  return {
    x: screenX / scale - offsetX,
    y: screenY / scale - offsetY,
  };
}

export function snapToGrid(worldX: number, worldY: number, gridSize: number) {
  return {
    x: Math.floor(worldX / gridSize) * gridSize,
    y: Math.floor(worldY / gridSize) * gridSize,
  };
}

export function isPointInComponent(
  x: number,
  y: number,
  item: PlacedItem,
  gridSize: number
) {
  const margin = 2;
  const wCells = (item.config && item.config.widthCells) || 1;
  const hCells = (item.config && item.config.heightCells) || 1;
  const totalW = gridSize * wCells;
  const totalH = gridSize * hCells;
  return (
    x >= item.x - margin &&
    x <= item.x + totalW + margin &&
    y >= item.y - margin &&
    y <= item.y + totalH + margin
  );
}

export function getComponentAtPosition(
  placedItems: PlacedItem[],
  worldX: number,
  worldY: number,
  gridSize: number
) {
  for (let i = placedItems.length - 1; i >= 0; i--) {
    if (isPointInComponent(worldX, worldY, placedItems[i], gridSize)) {
      return placedItems[i];
    }
  }
  return null;
}

export default {
  screenToWorld,
  snapToGrid,
  isPointInComponent,
  getComponentAtPosition,
};
