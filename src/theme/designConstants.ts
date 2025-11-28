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

export default DESIGN;
