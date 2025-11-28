import type { ConfigItem } from "@/types/config";

export const DESIGN = {
  colors: {
    background: "#ffffff",
    border: "#e1e5e9",
    borderActive: "#007bff",
    borderSelected: "#ff6b35",
    text: "#2c3e50",
    textSecondary: "#6c757d",
    shadow: "rgba(0, 0, 0, 0.1)",
    shadowActive: "rgba(0, 123, 255, 0.2)",
    primary: "#007bff",
    success: "#28a745",
    warning: "#ffc107",
    danger: "#dc3545",
    info: "#17a2b8",
    light: "#f8f9fa",
    dark: "#343a40",
  },
  sizes: {
    cornerRadius: 8,
    borderWidth: 1,
    shadowBlur: 6,
    shadowOffset: 3,
    textPadding: 6,
    iconSize: 16,
    knobSize: 8,
  },
  typography: {
    label: {
      size: 12,
      weight: "600",
      family:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif',
    },
    value: {
      size: 16,
      weight: "600",
      family:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif',
    },
    small: {
      size: 9,
      weight: "400",
      family:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif',
    },
  },
};

function getCssVar(varName: string, fallback: string) {
  try {
    if (typeof window === "undefined" || !window.getComputedStyle)
      return fallback;
    const v = getComputedStyle(document.documentElement).getPropertyValue(
      varName
    );
    if (!v) return fallback;
    return v.trim();
  } catch (e) {
    return fallback;
  }
}

function parsePx(val: string, fallback: number) {
  if (!val) return fallback;
  const m = String(val).match(/(-?\d+(?:\.\d+)?)px/);
  return m ? Number(m[1]) : fallback;
}

function parseBoxShadow(
  varName: string,
  fallbackBlur: number,
  fallbackOffset: number
) {
  const val = getCssVar(varName, "");
  if (!val) return { blur: fallbackBlur, offset: fallbackOffset };
  const matches = String(val).match(/(-?\d+px)/g);
  if (!matches) return { blur: fallbackBlur, offset: fallbackOffset };
  const offset = parsePx(matches[0], fallbackOffset);
  const blur = matches[1] ? parsePx(matches[1], fallbackBlur) : fallbackBlur;
  return { blur, offset };
}

export function hexToRgba(hex: string, alpha = 1) {
  if (!hex) return `rgba(0,0,0,${alpha})`;
  const h = hex.replace("#", "").trim();
  const bigint = parseInt(h.substring(0, 6), 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

export function syncDesignWithCss() {
  DESIGN.colors.primary = getCssVar("--color-primary", DESIGN.colors.primary);
  DESIGN.colors.success = getCssVar("--color-success", DESIGN.colors.success);
  DESIGN.colors.danger = getCssVar("--color-danger", DESIGN.colors.danger);
  DESIGN.colors.warning = getCssVar("--color-warning", DESIGN.colors.warning);
  DESIGN.colors.info = getCssVar("--color-info", DESIGN.colors.info);
  DESIGN.colors.text = getCssVar("--text-primary", DESIGN.colors.text);
  DESIGN.colors.textSecondary = getCssVar(
    "--text-secondary",
    DESIGN.colors.textSecondary
  );
  DESIGN.colors.background = getCssVar(
    "--bg-primary",
    DESIGN.colors.background
  );
  DESIGN.colors.light = getCssVar("--bg-secondary", DESIGN.colors.light);
  DESIGN.colors.border = getCssVar("--border-medium", DESIGN.colors.border);

  DESIGN.sizes.cornerRadius = parsePx(
    getCssVar("--border-radius-xl", `${DESIGN.sizes.cornerRadius}px`),
    DESIGN.sizes.cornerRadius
  );

  const shadowMd = parseBoxShadow(
    "--shadow-md",
    DESIGN.sizes.shadowBlur,
    DESIGN.sizes.shadowOffset
  );
  DESIGN.sizes.shadowBlur = shadowMd.blur;
  DESIGN.sizes.shadowOffset = shadowMd.offset;
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  try {
    syncDesignWithCss();
  } catch (e) {}
}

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
  const min =
    Number.parseInt(String("min" in config ? config.min || 0 : 0)) || 0;
  const max =
    Number.parseInt(String("max" in config ? config.max || 127 : 127)) || 127;
  const currentValue =
    Number.parseInt(
      String("currentValue" in config ? config.currentValue || 0 : 0)
    ) || 0;
  const offset =
    Number.parseInt(String("offset" in config ? config.offset || 0 : 0)) || 0;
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
  DrawUtils.drawText(
    ctx,
    config.name || "Component",
    x + totalWidth / 2,
    y + margin + 12,
    innerWidth - 8,
    "label",
    scale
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
