import type { ComponentDrawer } from "./types";
import { drawSlider } from "./drawSlider";
import { drawRotary } from "./drawRotary";
import { drawDropdown } from "./drawDropdown";
import { drawButton } from "./drawButton";
import { drawToggleButton } from "./drawToggleButton";
import { drawLabel } from "./drawLabel";

/**
 * Registry of component drawers by type
 * Using the Strategy Pattern for extensibility
 */
export const componentDrawers: Record<string, ComponentDrawer> = {
  slider: drawSlider,
  rotary: drawRotary,
  dropdown: drawDropdown,
  button: drawButton,
  toggle_button: drawToggleButton,
  label: drawLabel,
};

export { type ComponentDrawer, type DrawerState } from "./types";
export {
  drawSlider,
  drawRotary,
  drawDropdown,
  drawButton,
  drawToggleButton,
  drawLabel,
};
