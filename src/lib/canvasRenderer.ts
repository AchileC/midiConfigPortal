import type { PlacedItem, ConfigItem } from "@/types/config";
import {
  DrawUtils,
  DESIGN,
  getAdjustedValue,
  drawComponentLabels,
  drawComponentBase,
  hexToRgba,
} from "./canvasDrawUtils";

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

function drawSlider(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  scale: number,
  x: number,
  y: number,
  config: ConfigItem,
  props: Partial<RendererState>
) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth, innerHeight } = drawComponentBase(
    ctx,
    x,
    y,
    config,
    isSelected,
    gridSize,
    scale
  );
  const { adjustedValue, percentage } = getAdjustedValue(config);

  const trackMargin = 10;
  const trackWidth = 12;
  const trackHeight = innerHeight - trackMargin * 2;
  const trackX = x + margin + (innerWidth - trackWidth) / 2;
  const trackY = y + margin + trackMargin;

  DrawUtils.roundedRect(ctx, trackX, trackY, trackWidth, trackHeight, 6);
  ctx.fillStyle = DESIGN.colors.light;
  ctx.fill();
  ctx.strokeStyle = DESIGN.colors.border;
  ctx.lineWidth = 1 / scale;
  ctx.stroke();

  const progressHeight = trackHeight * percentage;
  const progressY = trackY + trackHeight - progressHeight;
  if (progressHeight > 0) {
    DrawUtils.roundedRect(
      ctx,
      trackX + 1,
      progressY,
      trackWidth - 2,
      progressHeight - 1,
      5
    );
    const primary = config.bg || DESIGN.colors.primary;
    const gradient = DrawUtils.createLinearGradient(
      ctx,
      trackX,
      progressY,
      0,
      progressHeight,
      primary,
      DrawUtils.adjustColor(primary, -20)
    );
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  const knobSize = 16;
  const knobY = progressY - knobSize / 2;
  const knobX = trackX + (trackWidth - knobSize) / 2;
  DrawUtils.applyShadow(ctx);
  DrawUtils.roundedRect(ctx, knobX, knobY, knobSize, knobSize / 2, 3);
  ctx.fillStyle = DESIGN.colors.background;
  ctx.fill();
  ctx.strokeStyle = config.bg || DESIGN.colors.primary;
  ctx.lineWidth = 2 / scale;
  ctx.stroke();
  DrawUtils.clearShadow(ctx);

  drawComponentLabels(
    ctx,
    gridSize,
    x,
    y,
    config,
    adjustedValue,
    margin,
    innerWidth,
    scale
  );
}

function drawRotary(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  scale: number,
  x: number,
  y: number,
  config: ConfigItem,
  props: Partial<RendererState>
) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth } = drawComponentBase(
    ctx,
    x,
    y,
    config,
    isSelected,
    gridSize,
    scale
  );
  const { adjustedValue, percentage } = getAdjustedValue(config);
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = gridSize * wCells;
  const totalH = gridSize * hCells;
  const centerX = x + totalW / 2;
  const centerY = y + totalH / 2;
  const minDimension = Math.min(totalW, totalH);
  const radius = (minDimension / 2) * 0.8;
  const trackWidth = Math.max(3, radius / 5);

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = DESIGN.colors.light;
  ctx.lineWidth = trackWidth / scale;
  ctx.stroke();

  const startAngle = Math.PI * 0.75;
  const endAngle = startAngle + percentage * Math.PI * 1.5;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, startAngle, endAngle);
  ctx.strokeStyle = config.bg || DESIGN.colors.primary;
  ctx.lineWidth = trackWidth / scale;
  ctx.lineCap = "round";
  ctx.stroke();

  const indicatorX = centerX + Math.cos(endAngle) * radius;
  const indicatorY = centerY + Math.sin(endAngle) * radius;
  DrawUtils.applyShadow(ctx);
  ctx.beginPath();
  ctx.arc(indicatorX, indicatorY, 4 / scale, 0, Math.PI * 2);
  ctx.fillStyle = config.bg || DESIGN.colors.primary;
  ctx.fill();
  DrawUtils.clearShadow(ctx);

  ctx.beginPath();
  ctx.arc(centerX, centerY, 6 / scale, 0, Math.PI * 2);
  ctx.fillStyle = DESIGN.colors.background;
  ctx.fill();
  ctx.strokeStyle = DESIGN.colors.border;
  ctx.lineWidth = 1 / scale;
  ctx.stroke();

  drawComponentLabels(
    ctx,
    gridSize,
    x,
    y,
    config,
    adjustedValue,
    margin,
    innerWidth,
    scale
  );
}

function drawDropdown(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  scale: number,
  x: number,
  y: number,
  config: ConfigItem
) {
  const isSelected = false;
  const { margin, innerWidth, innerHeight } = drawComponentBase(
    ctx,
    x,
    y,
    config,
    isSelected,
    gridSize,
    scale
  );

  const selectMargin = 8;
  const selectHeight = 24;
  const selectY = y + margin + innerHeight - selectHeight - selectMargin;
  DrawUtils.roundedRect(
    ctx,
    x + margin + selectMargin,
    selectY,
    innerWidth - selectMargin * 2,
    selectHeight,
    4
  );
  ctx.fillStyle = config.bg || DESIGN.colors.light;
  ctx.fill();
  ctx.strokeStyle = DESIGN.colors.border;
  ctx.lineWidth = 1 / scale;
  ctx.stroke();

  const arrowSize = 4;
  const wCells = config.widthCells || 1;
  const totalW = gridSize * wCells;
  const arrowX = x + totalW - margin - selectMargin - arrowSize;
  const arrowY = selectY + selectHeight / 2;
  ctx.fillStyle = DESIGN.colors.textSecondary;
  ctx.beginPath();
  ctx.moveTo(arrowX - arrowSize, arrowY - arrowSize / 2);
  ctx.lineTo(arrowX + arrowSize, arrowY - arrowSize / 2);
  ctx.lineTo(arrowX, arrowY + arrowSize / 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = DESIGN.colors.text;
  DrawUtils.drawText(
    ctx,
    config.name || "Dropdown",
    x + totalW / 2,
    y + margin + 12,
    innerWidth - 8,
    "label",
    scale
  );
  let selectedText = "Option";
  if (Array.isArray(config.items) && typeof config.selectedIndex === "number") {
    const sel = config.items[config.selectedIndex];
    if (sel && typeof (sel as { label?: string }).label === "string")
      selectedText = (sel as { label?: string }).label as string;
  }
  ctx.fillStyle = DESIGN.colors.text;
  DrawUtils.drawText(
    ctx,
    selectedText,
    x + gridSize / 2,
    selectY + selectHeight / 2,
    innerWidth - selectMargin * 3,
    "value",
    scale
  );
}

function drawButton(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  scale: number,
  x: number,
  y: number,
  config: ConfigItem,
  props: Partial<RendererState>
) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const isPressed = ("isPressed" in config && config.isPressed) || false;
  const pressOffset = isPressed ? 1 : 0;
  const margin = 4;
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = gridSize * wCells;
  const totalH = gridSize * hCells;
  const innerWidth = totalW - margin * 2;
  const innerHeight = totalH - margin * 2;
  if (!isPressed) DrawUtils.applyShadow(ctx, isSelected);
  const bgColor = config.bg || DESIGN.colors.primary;
  DrawUtils.roundedRect(
    ctx,
    x + margin + pressOffset,
    y + margin + pressOffset,
    innerWidth,
    innerHeight
  );
  const gradient = DrawUtils.createLinearGradient(
    ctx,
    x + margin,
    y + margin,
    0,
    innerHeight,
    isPressed ? DrawUtils.adjustColor(bgColor, -20) : bgColor,
    isPressed ? bgColor : DrawUtils.adjustColor(bgColor, -30)
  );
  ctx.fillStyle = gradient;
  ctx.fill();
  DrawUtils.clearShadow(ctx);
  ctx.strokeStyle = DrawUtils.adjustColor(bgColor, -40);
  ctx.lineWidth = 1 / scale;
  ctx.stroke();
  if (isSelected) {
    ctx.strokeStyle = DESIGN.colors.borderSelected;
    ctx.lineWidth = 2 / scale;
    ctx.stroke();
  }
  ctx.fillStyle = "white";
  DrawUtils.drawText(
    ctx,
    config.name || "Button",
    x + totalW / 2 + pressOffset,
    y + totalH / 2 + pressOffset,
    innerWidth - 8,
    "label",
    scale
  );
}

function drawToggleButton(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  scale: number,
  x: number,
  y: number,
  config: ConfigItem,
  props: Partial<RendererState>
) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth, innerHeight } = drawComponentBase(
    ctx,
    x,
    y,
    config,
    isSelected,
    gridSize,
    scale
  );
  const isToggled = ("isToggled" in config && config.isToggled) || false;
  const railWidth = innerWidth - 16;
  const railHeight = 12;
  const railX = x + margin + 8;
  const railY = y + margin + innerHeight - railHeight - 12;
  DrawUtils.roundedRect(
    ctx,
    railX,
    railY,
    railWidth,
    railHeight,
    railHeight / 2
  );
  const railColor = isToggled
    ? config.bg || DESIGN.colors.success
    : DESIGN.colors.border;
  ctx.fillStyle = railColor;
  ctx.fill();
  const knobSize = railHeight + 3;
  const knobY = railY - 1.5;
  const knobX = isToggled ? railX + railWidth - knobSize + 1.5 : railX - 1.5;
  DrawUtils.applyShadow(ctx);
  ctx.beginPath();
  ctx.arc(
    knobX + knobSize / 2,
    knobY + knobSize / 2,
    knobSize / 2,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = DESIGN.colors.background;
  ctx.fill();
  ctx.strokeStyle = isToggled
    ? config.bg || DESIGN.colors.success
    : DESIGN.colors.border;
  ctx.lineWidth = 1 / scale;
  ctx.stroke();
  DrawUtils.clearShadow(ctx);
  ctx.fillStyle = DESIGN.colors.text;
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = gridSize * wCells;
  const totalH = gridSize * hCells;
  DrawUtils.drawText(
    ctx,
    config.name || "Toggle",
    x + totalW / 2,
    y + margin + 12,
    innerWidth - 8,
    "label",
    scale
  );
  ctx.fillStyle = isToggled
    ? config.bg || DESIGN.colors.success
    : DESIGN.colors.textSecondary;
  DrawUtils.drawText(
    ctx,
    isToggled ? "ON" : "OFF",
    x + totalW / 2,
    y + totalH - margin - 8,
    null,
    "small",
    scale
  );
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  scale: number,
  x: number,
  y: number,
  config: ConfigItem,
  props: Partial<RendererState>
) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth, innerHeight } = drawComponentBase(
    ctx,
    x,
    y,
    config,
    isSelected,
    gridSize,
    scale
  );

  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = gridSize * wCells;
  const totalH = gridSize * hCells;

  const bgColor = config.bg || "#007bff";
  ctx.fillStyle = bgColor;
  ctx.fillRect(x + margin, y + margin, innerWidth, innerHeight);

  const text = (("text" in config ? config.text : undefined) ||
    "Label") as string;
  const textColor = (("textColor" in config ? config.textColor : undefined) ||
    "#000000") as string;
  const fontSize = (("fontSize" in config ? config.fontSize : undefined) ||
    14) as number;

  ctx.fillStyle = textColor;
  ctx.font = `${fontSize}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const testLine = currentLine + " " + words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > innerWidth - 8) {
      lines.push(currentLine);
      currentLine = words[i];
    } else {
      currentLine = testLine;
    }
  }
  lines.push(currentLine);

  const lineHeight = fontSize * 1.2;
  const totalTextHeight = lines.length * lineHeight;
  const startY = y + totalH / 2 - totalTextHeight / 2 + lineHeight / 2;

  lines.forEach((line, index) => {
    ctx.fillText(line, x + totalW / 2, startY + index * lineHeight);
  });
}

function drawDefaultComponent(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  scale: number,
  x: number,
  y: number,
  config: ConfigItem,
  type: string
) {
  const isSelected = false;
  const { margin, innerWidth, innerHeight } = drawComponentBase(
    ctx,
    x,
    y,
    config,
    isSelected,
    gridSize,
    scale
  );
  ctx.fillStyle = config.bg || DESIGN.colors.light;
  ctx.fillRect(x + margin + 2, y + margin + 2, innerWidth - 4, innerHeight - 4);
  ctx.fillStyle = DESIGN.colors.text;
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = gridSize * wCells;
  const totalH = gridSize * hCells;
  DrawUtils.drawText(
    ctx,
    type.toUpperCase(),
    x + totalW / 2,
    y + totalH / 2,
    innerWidth - 8,
    "label",
    scale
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
  const drawers: Record<string, Function> = {
    slider: drawSlider,
    rotary: drawRotary,
    dropdown: drawDropdown,
    button: drawButton,
    toggle_button: drawToggleButton,
    label: drawLabel,
  };
  const drawer =
    drawers[type] ||
    ((x: number, y: number, config: ConfigItem) =>
      drawDefaultComponent(
        ctx,
        state.gridSize,
        state.scale,
        x,
        y,
        config,
        type
      ));
  if (drawer === drawDefaultComponent) {
    drawDefaultComponent(ctx, state.gridSize, state.scale, x, y, config, type);
  } else {
    drawer(ctx, state.gridSize, state.scale, x, y, config, state);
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
