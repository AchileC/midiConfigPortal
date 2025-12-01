import type { ConfigItem } from "@/types/config";
import type { ComponentDrawer, DrawerState } from "./types";
import { DrawUtils, DESIGN, drawComponentBase } from "../canvasDrawUtils";

export const drawToggleButton: ComponentDrawer = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  config: ConfigItem,
  state: DrawerState
) => {
  const isSelected = state.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth, innerHeight } = drawComponentBase(
    ctx,
    x,
    y,
    config,
    isSelected,
    state.gridSize,
    state.scale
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
  ctx.lineWidth = 1 / state.scale;
  ctx.stroke();
  DrawUtils.clearShadow(ctx);

  ctx.fillStyle = DESIGN.colors.text;
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = state.gridSize * wCells;
  const totalH = state.gridSize * hCells;
  DrawUtils.drawText(
    ctx,
    config.name || "Toggle",
    x + totalW / 2,
    y + margin + 12,
    innerWidth - 8,
    "label",
    state.scale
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
    state.scale
  );
};
