import type { ConfigItem } from "@/types/config";
import {
  DESIGN,
  syncDesignWithCss,
  hexToRgba,
  getContrastTextColor,
} from "@/theme/designConstants";

export { DESIGN, syncDesignWithCss, hexToRgba, getContrastTextColor };

export const DrawUtils = {
  roundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius = DESIGN.sizes.cornerRadius
  ) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  },

  applyShadow(ctx: CanvasRenderingContext2D, selected = false) {
    const blur = selected
      ? DESIGN.sizes.shadowBlur * 2
      : DESIGN.sizes.shadowBlur;
    const color = selected ? DESIGN.colors.shadowActive : DESIGN.colors.shadow;
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = DESIGN.sizes.shadowOffset;
  },

  clearShadow(ctx: CanvasRenderingContext2D) {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  },

  setTextStyle(ctx: CanvasRenderingContext2D, style = "label", scale = 1) {
    const typography = DESIGN.typography as Record<
      string,
      { size: number; weight: string; family: string }
    >;
    const textStyle = typography[style];
    ctx.font = `${textStyle.weight} ${textStyle.size}px ${textStyle.family}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
  },

  drawText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number | null = null,
    style = "label",
    scale = 1
  ) {
    this.setTextStyle(ctx, style, scale);
    if (maxWidth && ctx.measureText(text).width > maxWidth) {
      let truncated = text;
      while (
        ctx.measureText(truncated + "...").width > maxWidth &&
        truncated.length > 0
      ) {
        truncated = truncated.slice(0, -1);
      }
      text = truncated + "...";
    }
    ctx.fillText(text, x, y);
  },

  createLinearGradient(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    color1: string,
    color2: string
  ) {
    const gradient = ctx.createLinearGradient(x, y, x, y + height);
    gradient.addColorStop(0, color1);
    gradient.addColorStop(1, color2);
    return gradient;
  },

  adjustColor(color: string, amount: number) {
    const num = parseInt(color.replace("#", ""), 16);
    const amt = Math.round(2.55 * amount);
    const R = Math.max(0, Math.min(255, (num >> 16) + amt));
    const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
    const B = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
    return "#" + ((R << 16) | (G << 8) | B).toString(16).padStart(6, "0");
  },
};

export function getAdjustedValue(config: ConfigItem) {
  const readInt = (value: unknown, fallback: number) => {
    const parsed = Number.parseInt(String(value), 10);
    return Number.isNaN(parsed) ? fallback : parsed;
  };

  const configWithValues = config as Record<string, unknown>;
  const min = readInt(configWithValues.min, 0);
  const max = readInt(configWithValues.max, 127);
  const currentValue = readInt(configWithValues.currentValue, 0);
  const offset = readInt(configWithValues.offset, 0);
  const adjustedValue = currentValue + offset;
  const percentage = max === min ? 0 : (currentValue - min) / (max - min);
  return { min, max, currentValue, offset, adjustedValue, percentage };
}

export function drawComponentBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  config: ConfigItem,
  isSelected: boolean,
  gridSize: number,
  scale = 1
) {
  const margin = 4;
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalWidth = gridSize * wCells;
  const totalHeight = gridSize * hCells;
  const innerWidth = totalWidth - margin * 2;
  const innerHeight = totalHeight - margin * 2;

  DrawUtils.applyShadow(ctx, isSelected);
  DrawUtils.roundedRect(ctx, x + margin, y + margin, innerWidth, innerHeight);
  ctx.fillStyle = DESIGN.colors.background;
  ctx.fill();

  DrawUtils.clearShadow(ctx);

  ctx.strokeStyle = isSelected
    ? DESIGN.colors.borderSelected
    : DESIGN.colors.border;
  ctx.lineWidth = (isSelected ? 2 : 1) / scale;
  ctx.stroke();

  return { margin, innerWidth, innerHeight };
}

export function drawComponentLabels(
  ctx: CanvasRenderingContext2D,
  gridSize: number,
  x: number,
  y: number,
  config: ConfigItem,
  value: number,
  margin: number,
  innerWidth: number,
  scale = 1
) {
  const wCells = config.widthCells || 1;
  const hCells = config.heightCells || 1;
  const totalWidth = gridSize * wCells;
  const totalHeight = gridSize * hCells;

  ctx.fillStyle = DESIGN.colors.text;
  const configValues = config as Record<string, unknown>;
  const rawTitleFontSize = Number.parseInt(
    String(configValues.titleFontSize ?? 12),
    10
  );
  const titleFontSize = Number.isNaN(rawTitleFontSize)
    ? 12
    : Math.max(8, Math.min(32, rawTitleFontSize));

  const typography = DESIGN.typography as Record<
    string,
    { size: number; weight: string; family: string }
  >;
  const labelStyle = typography.label;
  ctx.font = `${labelStyle.weight} ${titleFontSize}px ${labelStyle.family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  let titleText = config.name || "Component";
  const maxTitleWidth = innerWidth - 8;
  if (ctx.measureText(titleText).width > maxTitleWidth) {
    while (
      ctx.measureText(`${titleText}...`).width > maxTitleWidth &&
      titleText.length > 0
    ) {
      titleText = titleText.slice(0, -1);
    }
    titleText = `${titleText}...`;
  }

  ctx.fillText(
    titleText,
    x + totalWidth / 2,
    y + margin + Math.max(10, titleFontSize / 2 + 4)
  );

  ctx.fillStyle = DESIGN.colors.textSecondary;
  DrawUtils.drawText(
    ctx,
    `${value}`,
    x + totalWidth - margin - 8,
    y + totalHeight - margin - 8,
    null,
    "value",
    scale
  );
}

export default { DESIGN, DrawUtils, getAdjustedValue, drawComponentLabels };
