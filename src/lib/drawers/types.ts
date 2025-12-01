import type { PlacedItem, ConfigItem } from "@/types/config";

export interface DrawerState {
  gridSize: number;
  scale: number;
  selectedComponent: PlacedItem | null;
  currentMode: string;
  flashedIds: Record<number, boolean>;
}

export type ComponentDrawer = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  config: ConfigItem,
  state: DrawerState
) => void;
