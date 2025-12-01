import type { ConfigItem } from "@/types/config";
import type { ComponentDrawer, DrawerState } from "./types";
import {
  DrawUtils,
  DESIGN,
  getAdjustedValue,
  drawComponentLabels,
  drawComponentBase,
} from "../canvasDrawUtils";

export const drawRotary: ComponentDrawer = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  config: ConfigItem,
  state: DrawerState
) => {
  const isSelected = state.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth } = drawComponentBase(
    ctx,
    x,
    y,
    config,
    isSelected,
    state.gridSize,
    state.scale
  );
  const { adjustedValue, percentage } = getAdjustedValue(config);
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = state.gridSize * wCells;
  const totalH = state.gridSize * hCells;
  const centerX = x + totalW / 2;
  const centerY = y + totalH / 2;
  const minDimension = Math.min(totalW, totalH);
  const radius = (minDimension / 2) * 0.8;
  const trackWidth = Math.max(3, radius / 5);

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = DESIGN.colors.light;
  ctx.lineWidth = trackWidth / state.scale;
  ctx.stroke();

  const startAngle = Math.PI * 0.75;
  const endAngle = startAngle + percentage * Math.PI * 1.5;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, startAngle, endAngle);
  ctx.strokeStyle = config.bg || DESIGN.colors.primary;
  ctx.lineWidth = trackWidth / state.scale;
  ctx.lineCap = "round";
  ctx.stroke();

  const indicatorX = centerX + Math.cos(endAngle) * radius;
  const indicatorY = centerY + Math.sin(endAngle) * radius;
  DrawUtils.applyShadow(ctx);
  ctx.beginPath();
  ctx.arc(indicatorX, indicatorY, 4 / state.scale, 0, Math.PI * 2);
  ctx.fillStyle = config.bg || DESIGN.colors.primary;
  ctx.fill();
  DrawUtils.clearShadow(ctx);

  ctx.beginPath();
  ctx.arc(centerX, centerY, 6 / state.scale, 0, Math.PI * 2);
  ctx.fillStyle = DESIGN.colors.background;
  ctx.fill();
  ctx.strokeStyle = DESIGN.colors.border;
  ctx.lineWidth = 1 / state.scale;
  ctx.stroke();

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
