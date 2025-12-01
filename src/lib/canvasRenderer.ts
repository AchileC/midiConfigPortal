import type { PlacedItem, ConfigItem } from "@/types/config";
import {
  DrawUtils,
  DESIGN,
  drawComponentBase,
  hexToRgba,
} from "./canvasDrawUtils";
import { componentDrawers, type DrawerState } from "./drawers";

export interface RendererState {
  placedItems: PlacedItem[];
  gridSize: number;
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  currentMode: string;
  selectedComponent: PlacedItem | null;
  selectedItems: number[];
  isLasso: boolean;
  lassoRect: { x: number; y: number; w: number; h: number } | null;
  isResizing: boolean;
  resizingComponent: PlacedItem | null;
  resizingPreview: { w: number; h: number } | null;
  isDraggingComponent: boolean;
  draggedComponent: PlacedItem | null;
  isDraggingMultiple: boolean;
  draggedItems: PlacedItem[];
  flashedIds: Record<number, boolean>;
  pendingPlacement?: PlacedItem | null;
  pendingGroupPlacement?: PlacedItem[];
  ghostPosition?: { x: number; y: number } | null;
}

let gridCacheCanvas: HTMLCanvasElement | null = null;
let gridCacheKey: string | null = null;

function makeGridCacheKey(state: RendererState) {
  return [
    state.canvasWidth,
    state.canvasHeight,
    state.gridSize,
    Math.round(state.scale * 100),
    Math.round(state.offsetX * 100),
    Math.round(state.offsetY * 100),
    state.currentMode,
  ].join("_");
}

function renderGridToCache(state: RendererState) {
  try {
    const w = Math.max(1, Math.floor(state.canvasWidth));
    const h = Math.max(1, Math.floor(state.canvasHeight));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return null;

    ctx.save();
    ctx.scale(state.scale, state.scale);
    ctx.translate(state.offsetX, state.offsetY);

    if (state.currentMode === "edit") {
      ctx.strokeStyle = DESIGN.colors.border;
      ctx.lineWidth = 0.5 / state.scale;
      const visibleLeft = -state.offsetX;
      const visibleTop = -state.offsetY;
      const visibleRight = visibleLeft + state.canvasWidth / state.scale;
      const visibleBottom = visibleTop + state.canvasHeight / state.scale;

      const startX = Math.floor(visibleLeft / state.gridSize) * state.gridSize;
      const endX = Math.ceil(visibleRight / state.gridSize) * state.gridSize;
      for (let x = startX; x <= endX; x += state.gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, visibleTop);
        ctx.lineTo(x, visibleBottom);
        ctx.stroke();
      }
      const startY = Math.floor(visibleTop / state.gridSize) * state.gridSize;
      const endY = Math.ceil(visibleBottom / state.gridSize) * state.gridSize;
      for (let y = startY; y <= endY; y += state.gridSize) {
        ctx.beginPath();
        ctx.moveTo(visibleLeft, y);
        ctx.lineTo(visibleRight, y);
        ctx.stroke();
      }
    }

    ctx.restore();
    return c;
  } catch (e) {
    return null;
  }
}

function drawDefaultComponent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  config: ConfigItem,
  type: string,
  state: DrawerState
) {
  const isSelected = false;
  const { margin, innerWidth, innerHeight } = drawComponentBase(
    ctx,
    x,
    y,
    config,
    isSelected,
    state.gridSize,
    state.scale
  );
  ctx.fillStyle = config.bg || DESIGN.colors.light;
  ctx.fillRect(x + margin + 2, y + margin + 2, innerWidth - 4, innerHeight - 4);
  ctx.fillStyle = DESIGN.colors.text;
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = state.gridSize * wCells;
  const totalH = state.gridSize * hCells;
  DrawUtils.drawText(
    ctx,
    type.toUpperCase(),
    x + totalW / 2,
    y + totalH / 2,
    innerWidth - 8,
    "label",
    state.scale
  );
}

function isInteractiveComponent(type: string) {
  return ["slider", "rotary", "dropdown", "button", "toggle_button"].includes(
    type
  );
}

export function drawComponent(
  ctx: CanvasRenderingContext2D,
  item: PlacedItem,
  state: RendererState
) {
  const { type, x, y, config } = item;
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = state.gridSize * wCells;
  const totalH = state.gridSize * hCells;

  // Build drawer state from renderer state
  const drawerState: DrawerState = {
    gridSize: state.gridSize,
    scale: state.scale,
    selectedComponent: state.selectedComponent,
    currentMode: state.currentMode,
    flashedIds: state.flashedIds,
  };

  // Use the drawer from the registry (Strategy Pattern)
  const drawer = componentDrawers[type];
  if (drawer) {
    drawer(ctx, x, y, config, drawerState);
  } else {
    // Fallback for unknown component types
    drawDefaultComponent(ctx, x, y, config, type, drawerState);
  }

  if (state.flashedIds[config.id]) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = DESIGN.colors.warning;
    ctx.lineWidth = 4 / state.scale;
    ctx.shadowColor = DESIGN.colors.warning;
    ctx.shadowBlur = 12 / state.scale;
    ctx.strokeRect(
      x + 2 / state.scale,
      y + 2 / state.scale,
      totalW - 4 / state.scale,
      totalH - 4 / state.scale
    );
    ctx.restore();
  }

  if (state.currentMode === "edit") {
    if (state.selectedComponent?.config.id === config.id) {
      ctx.strokeStyle = DESIGN.colors.borderSelected;
      ctx.lineWidth = 3 / state.scale;
      ctx.strokeRect(x, y, totalW, totalH);
    }
    if (state.selectedItems && state.selectedItems.includes(config.id)) {
      ctx.strokeStyle = DESIGN.colors.info;
      ctx.lineWidth = 2 / state.scale;
      ctx.setLineDash([4 / state.scale, 4 / state.scale]);
      ctx.strokeRect(
        x + 2 / state.scale,
        y + 2 / state.scale,
        totalW - 4 / state.scale,
        totalH - 4 / state.scale
      );
      ctx.setLineDash([]);
    }

    if (
      state.isDraggingComponent &&
      state.draggedComponent?.config.id === config.id
    ) {
      ctx.strokeStyle = DESIGN.colors.success;
      ctx.lineWidth = 2 / state.scale;
      ctx.setLineDash([5 / state.scale, 5 / state.scale]);
      ctx.strokeRect(x, y, totalW, totalH);
      ctx.setLineDash([]);
    }
    if (state.selectedComponent?.config.id === config.id) {
      const handleSize = Math.min(12, state.gridSize * 0.5);
      const hx = x + totalW - handleSize - 4;
      const hy = y + totalH - handleSize - 4;
      ctx.fillStyle = DESIGN.colors.primary;
      ctx.fillRect(hx, hy, handleSize, handleSize);
      ctx.strokeStyle = DESIGN.colors.background;
      ctx.lineWidth = 1.5 / state.scale;
      ctx.strokeRect(hx, hy, handleSize, handleSize);
      ctx.beginPath();
      ctx.moveTo(hx + handleSize * 0.25, hy + handleSize * 0.75);
      ctx.lineTo(hx + handleSize * 0.75, hy + handleSize * 0.25);
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 1 / state.scale;
      ctx.stroke();
    }
  } else if (state.currentMode === "run" && isInteractiveComponent(type)) {
    ctx.strokeStyle = hexToRgba(DESIGN.colors.success, 0.31);
    ctx.lineWidth = 1 / state.scale;
    ctx.strokeRect(x, y, totalW, totalH);
  }
}

export function drawGrid(ctx: CanvasRenderingContext2D, state: RendererState) {
  if (!ctx) return;
  ctx.clearRect(0, 0, state.canvasWidth, state.canvasHeight);

  const key = makeGridCacheKey(state);
  if (state.currentMode === "edit") {
    if (!gridCacheCanvas || gridCacheKey !== key) {
      const c = renderGridToCache(state);
      if (c) {
        gridCacheCanvas = c;
        gridCacheKey = key;
      }
    }
    if (gridCacheCanvas) {
      ctx.drawImage(gridCacheCanvas, 0, 0);
    } else {
      ctx.save();
      ctx.scale(state.scale, state.scale);
      ctx.translate(state.offsetX, state.offsetY);
      const visibleLeft = -state.offsetX;
      const visibleTop = -state.offsetY;
      const visibleRight = visibleLeft + state.canvasWidth / state.scale;
      const visibleBottom = visibleTop + state.canvasHeight / state.scale;

      ctx.strokeStyle = DESIGN.colors.border;
      ctx.lineWidth = 0.5 / state.scale;
      const startX = Math.floor(visibleLeft / state.gridSize) * state.gridSize;
      const endX = Math.ceil(visibleRight / state.gridSize) * state.gridSize;
      for (let x = startX; x <= endX; x += state.gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, visibleTop);
        ctx.lineTo(x, visibleBottom);
        ctx.stroke();
      }
      const startY = Math.floor(visibleTop / state.gridSize) * state.gridSize;
      const endY = Math.ceil(visibleBottom / state.gridSize) * state.gridSize;
      for (let y = startY; y <= endY; y += state.gridSize) {
        ctx.beginPath();
        ctx.moveTo(visibleLeft, y);
        ctx.lineTo(visibleRight, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.save();
  ctx.scale(state.scale, state.scale);
  ctx.translate(state.offsetX, state.offsetY);

  const visibleLeft = -state.offsetX;
  const visibleTop = -state.offsetY;
  const visibleRight = visibleLeft + state.canvasWidth / state.scale;
  const visibleBottom = visibleTop + state.canvasHeight / state.scale;

  for (const item of state.placedItems) {
    const wCells = item.config.widthCells || 1;
    const hCells = item.config.heightCells || 1;
    const totalW = state.gridSize * wCells;
    const totalH = state.gridSize * hCells;
    if (
      item.x + totalW >= visibleLeft &&
      item.x <= visibleRight &&
      item.y + totalH >= visibleTop &&
      item.y <= visibleBottom
    ) {
      drawComponent(ctx, item, state);
    }
  }

  if (state.isLasso && state.lassoRect && ctx) {
    ctx.save();
    ctx.strokeStyle = DESIGN.colors.primary;
    ctx.setLineDash([6 / state.scale, 4 / state.scale]);
    ctx.lineWidth = 1 / state.scale;
    ctx.strokeRect(
      state.lassoRect.x,
      state.lassoRect.y,
      state.lassoRect.w,
      state.lassoRect.h
    );
    ctx.restore();
  }

  if (state.isResizing && state.resizingComponent && state.resizingPreview) {
    const comp = state.resizingComponent;
    const w = state.resizingPreview.w * state.gridSize;
    const h = state.resizingPreview.h * state.gridSize;
    ctx.save();
    ctx.fillStyle = hexToRgba(DESIGN.colors.borderSelected, 0.08);
    ctx.fillRect(comp.x, comp.y, w, h);
    ctx.strokeStyle = hexToRgba(DESIGN.colors.borderSelected, 0.75);
    ctx.setLineDash([6 / state.scale, 4 / state.scale]);
    ctx.lineWidth = 3 / state.scale;
    ctx.strokeRect(comp.x, comp.y, w, h);
    ctx.restore();
  }

  if (state.isDraggingComponent && state.draggedComponent) {
    ctx.globalAlpha = 0.7;
    drawComponent(ctx, state.draggedComponent, state);
    ctx.globalAlpha = 1;
  }

  if (state.pendingPlacement && state.ghostPosition) {
    const ghostItem = {
      ...state.pendingPlacement,
      x: state.ghostPosition.x,
      y: state.ghostPosition.y,
    };
    ctx.save();
    ctx.globalAlpha = 0.5;
    drawComponent(ctx, ghostItem, state);

    const wCells = ghostItem.config.widthCells || 1;
    const hCells = ghostItem.config.heightCells || 1;
    const totalW = state.gridSize * wCells;
    const totalH = state.gridSize * hCells;
    ctx.strokeStyle = DESIGN.colors.primary;
    ctx.setLineDash([6 / state.scale, 4 / state.scale]);
    ctx.lineWidth = 2 / state.scale;
    ctx.strokeRect(ghostItem.x, ghostItem.y, totalW, totalH);
    ctx.restore();
  }

  if (
    state.pendingGroupPlacement &&
    state.pendingGroupPlacement.length > 0 &&
    state.ghostPosition
  ) {
    let minX = Infinity,
      minY = Infinity;
    for (const item of state.pendingGroupPlacement) {
      if (item.x < minX) minX = item.x;
      if (item.y < minY) minY = item.y;
    }

    ctx.save();
    ctx.globalAlpha = 0.5;

    for (const item of state.pendingGroupPlacement) {
      const ghostItem = {
        ...item,
        x: state.ghostPosition.x + (item.x - minX),
        y: state.ghostPosition.y + (item.y - minY),
      };
      drawComponent(ctx, ghostItem, state);
    }

    let maxX = -Infinity,
      maxY = -Infinity;
    minX = Infinity;
    minY = Infinity;
    for (const item of state.pendingGroupPlacement) {
      const itemX =
        state.ghostPosition.x +
        (item.x - (state.pendingGroupPlacement[0]?.x || 0));
      const itemY =
        state.ghostPosition.y +
        (item.y - (state.pendingGroupPlacement[0]?.y || 0));
      const wCells = item.config.widthCells || 1;
      const hCells = item.config.heightCells || 1;
      if (itemX < minX) minX = itemX;
      if (itemY < minY) minY = itemY;
      if (itemX + wCells * state.gridSize > maxX)
        maxX = itemX + wCells * state.gridSize;
      if (itemY + hCells * state.gridSize > maxY)
        maxY = itemY + hCells * state.gridSize;
    }

    ctx.strokeStyle = DESIGN.colors.primary;
    ctx.setLineDash([6 / state.scale, 4 / state.scale]);
    ctx.lineWidth = 2 / state.scale;
    ctx.strokeRect(minX, minY, maxX - minX, maxY - minY);
    ctx.restore();
  }

  ctx.restore();
}

export default { drawGrid, drawComponent };
