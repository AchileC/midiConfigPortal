import type { ConfigItem } from "@/types/config";
import type { ComponentDrawer, DrawerState } from "./types";
import { DESIGN, drawComponentBase } from "../canvasDrawUtils";

export const drawLabel: ComponentDrawer = (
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

  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalW = state.gridSize * wCells;
  const totalH = state.gridSize * hCells;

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
};
