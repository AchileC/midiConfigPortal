import type { ConfigItem } from "@/types/config";
import type { ComponentDrawer, DrawerState } from "./types";
import { DrawUtils, DESIGN, getContrastTextColor } from "../canvasDrawUtils";

export const drawButton: ComponentDrawer = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  config: ConfigItem,
  state: DrawerState
) => {
  const isSelected = state.selectedComponent?.config?.id === config.id;
  const isPressed = ("isPressed" in config && config.isPressed) || false;
  const pressOffset = isPressed ? 1 : 0;
  const margin = 4;
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = state.gridSize * wCells;
  const totalH = state.gridSize * hCells;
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
  ctx.lineWidth = 1 / state.scale;
  ctx.stroke();

  if (isSelected) {
    ctx.strokeStyle = DESIGN.colors.borderSelected;
    ctx.lineWidth = 2 / state.scale;
    ctx.stroke();
  }

  ctx.fillStyle = getContrastTextColor(bgColor);
  DrawUtils.drawText(
    ctx,
    config.name || "Button",
    x + totalW / 2 + pressOffset,
    y + totalH / 2 + pressOffset,
    innerWidth - 8,
    "label",
    state.scale
  );
};
