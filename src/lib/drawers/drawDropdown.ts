import type { ConfigItem } from "@/types/config";
import type { ComponentDrawer, DrawerState } from "./types";
import {
  DrawUtils,
  DESIGN,
  drawComponentBase,
  getContrastTextColor,
} from "../canvasDrawUtils";

export const drawDropdown: ComponentDrawer = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  config: ConfigItem,
  state: DrawerState
) => {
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
  const boxFill = config.bg || DESIGN.colors.light;
  ctx.fillStyle = boxFill;
  ctx.fill();
  ctx.strokeStyle = DESIGN.colors.border;
  ctx.lineWidth = 1 / state.scale;
  ctx.stroke();

  const boxInk = getContrastTextColor(boxFill);
  const arrowSize = 4;
  const wCells = config.widthCells || 1;
  const totalW = state.gridSize * wCells;
  const arrowX = x + totalW - margin - selectMargin - arrowSize;
  const arrowY = selectY + selectHeight / 2;
  ctx.fillStyle = boxInk;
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
    state.scale
  );
  let selectedText = "Option";
  if (Array.isArray(config.items) && typeof config.selectedIndex === "number") {
    const sel = config.items[config.selectedIndex];
    if (sel && typeof (sel as { label?: string }).label === "string")
      selectedText = (sel as { label?: string }).label as string;
  }
  ctx.fillStyle = boxInk;
  DrawUtils.drawText(
    ctx,
    selectedText,
    x + totalW / 2 - arrowSize,
    selectY + selectHeight / 2,
    innerWidth - selectMargin * 3,
    "value",
    state.scale
  );
};
