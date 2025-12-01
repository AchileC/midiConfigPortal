import type { ConfigItem } from "@/types/config";
import type { ComponentDrawer, DrawerState } from "./types";
import {
  DrawUtils,
  DESIGN,
  getAdjustedValue,
  drawComponentLabels,
  drawComponentBase,
} from "../canvasDrawUtils";

export const drawSlider: ComponentDrawer = (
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
  ctx.lineWidth = 1 / state.scale;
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
  ctx.lineWidth = 2 / state.scale;
  ctx.stroke();
  DrawUtils.clearShadow(ctx);

  drawComponentLabels(
    ctx,
    state.gridSize,
    x,
    y,
    config,
    adjustedValue,
    margin,
    innerWidth,
    state.scale
  );
};
