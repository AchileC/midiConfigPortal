export const DESIGN = {
  colors: {
    background: "#161c24",
    border: "#2a3544",
    borderActive: "#38bdf8",
    borderSelected: "#f59e0b",
    text: "#f1f5f9",
    textSecondary: "#a1b0c4",
    shadow: "rgba(0, 0, 0, 0.45)",
    shadowActive: "rgba(245, 158, 11, 0.35)",
    primary: "#38bdf8",
    success: "#22c55e",
    warning: "#f59e0b",
    danger: "#dc2626",
    info: "#22d3ee",
    light: "#0d1117",
    dark: "#0b0e13",
  },
  sizes: {
    cornerRadius: 8,
    borderWidth: 1,
    shadowBlur: 8,
    shadowOffset: 3,
    textPadding: 6,
    iconSize: 16,
    knobSize: 8,
  },
  typography: {
    label: {
      size: 12,
      weight: "600",
      family: '"IBM Plex Sans", system-ui, -apple-system, sans-serif',
    },
    value: {
      size: 14,
      weight: "600",
      family: '"JetBrains Mono", ui-monospace, monospace',
    },
    small: {
      size: 10,
      weight: "600",
      family: '"JetBrains Mono", ui-monospace, monospace',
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

export function hexToRgba(hex: string, alpha = 1) {
  if (!hex) return `rgba(0,0,0,${alpha})`;
  const h = hex.replace("#", "").trim();
  const bigint = parseInt(h.substring(0, 6), 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

export function getContrastTextColor(
  hex: string,
  darkInk = "#090d12",
  lightInk = "#f1f5f9"
) {
  if (!hex || !hex.startsWith("#")) return lightInk;
  let h = hex.replace("#", "").trim();
  if (h.length === 3) {
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (h.length < 6) return lightInk;
  const r = parseInt(h.substring(0, 2), 16) / 255;
  const g = parseInt(h.substring(2, 4), 16) / 255;
  const b = parseInt(h.substring(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.55 ? darkInk : lightInk;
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
    "--bg-panel",
    DESIGN.colors.background
  );
  DESIGN.colors.light = getCssVar("--bg-recessed", DESIGN.colors.light);
  DESIGN.colors.border = getCssVar("--border-medium", DESIGN.colors.border);
  DESIGN.colors.borderSelected = getCssVar(
    "--color-warning",
    DESIGN.colors.borderSelected
  );

  DESIGN.sizes.cornerRadius = parsePx(
    getCssVar("--border-radius-lg", `${DESIGN.sizes.cornerRadius}px`),
    DESIGN.sizes.cornerRadius
  );
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  try {
    syncDesignWithCss();
  } catch (e) {}
}

export default DESIGN;
