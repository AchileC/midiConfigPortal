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
  const wCells = config.widthCells || 1;
  const totalW = state.gridSize * wCells;

  // Reserve space for top parameter label and bottom numeric readout so the arc never overlaps text
  const topReserve = 18;
  const bottomReserve = 12;
  const availH = Math.max(24, innerHeight - topReserve - bottomReserve);
  const centerX = x + totalW / 2;
  const centerY = y + margin + topReserve + availH / 2;
  const radius = Math.max(10, Math.min(innerWidth - 14, availH) * 0.44);
  const trackWidth = Math.max(3, Math.min(5, radius * 0.24));

  const startAngle = Math.PI * 0.75;
  const fullEndAngle = startAngle + Math.PI * 1.5;
  const valueEndAngle = startAngle + percentage * Math.PI * 1.5;
  const accent = config.bg || DESIGN.colors.primary;

  // 270-degree recessed track arc
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, startAngle, fullEndAngle);
  ctx.strokeStyle = DESIGN.colors.light;
  ctx.lineWidth = trackWidth;
  ctx.lineCap = "round";
  ctx.stroke();

  // Active value arc
  if (percentage > 0.005) {
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, valueEndAngle);
    ctx.strokeStyle = accent;
    ctx.lineWidth = trackWidth;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // Tactile hardware knob cap
  const capRadius = Math.max(6, radius - trackWidth - 2);
  ctx.beginPath();
  ctx.arc(centerX, centerY, capRadius, 0, Math.PI * 2);
  ctx.fillStyle = "#1c2430";
  ctx.fill();
  ctx.strokeStyle = DESIGN.colors.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Pointer indicator line on knob cap
  const pointerInner = capRadius * 0.25;
  const pointerOuter = capRadius * 0.85;
  ctx.beginPath();
  ctx.moveTo(
    centerX + Math.cos(valueEndAngle) * pointerInner,
    centerY + Math.sin(valueEndAngle) * pointerInner
  );
  ctx.lineTo(
    centerX + Math.cos(valueEndAngle) * pointerOuter,
    centerY + Math.sin(valueEndAngle) * pointerOuter
  );
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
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
