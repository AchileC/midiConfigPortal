import { getAdjustedValue } from "@/lib/canvasDrawUtils";
import type { PlacedItem } from "@/types/config";

export function useComponentInteractions(options: {
  sendMidiMessage: (c: PlacedItem) => void;
  emit: any;
  gridSize: number;
}) {
  const { sendMidiMessage, emit, gridSize } = options;

  function handleComponentInteraction(
    component: PlacedItem,
    worldX: number,
    worldY: number
  ) {
    const { config } = component;
    const relativeX = worldX - component.x;
    const relativeY = worldY - component.y;

    const interactions: Record<string, () => any> = {
      slider: () => {
        const sliderY = Math.max(2, Math.min(gridSize - 2, relativeY));
        const sliderPercentage = 1 - (sliderY - 2) / (gridSize - 4);
        const { min, max } = getAdjustedValue(config);
        config.currentValue = Math.round(min + sliderPercentage * (max - min));
      },
      rotary: () => {
        const centerX = gridSize / 2;
        const centerY = gridSize / 2;
        let angle =
          Math.atan2(relativeY - centerY, relativeX - centerX) + Math.PI * 0.75;
        if (angle < 0) angle += Math.PI * 2;
        if (angle > Math.PI * 1.5) angle = Math.PI * 1.5;
        const rotaryPercentage = angle / (Math.PI * 1.5);
        const { min, max } = getAdjustedValue(config);
        config.currentValue = Math.round(min + rotaryPercentage * (max - min));
      },
      dropdown: () => {
        return { type: "open-dropdown", component, worldX, worldY } as any;
      },
      button: () => {
        config.isPressed = true;
        setTimeout(() => {
          config.isPressed = false;
          sendMidiMessage(component);
        }, 100);
      },
      toggle_button: () => {
        config.isToggled = !config.isToggled;
      },
    };

    const interaction: any = interactions[component.type];
    if (interaction) {
      const result = interaction();
      if (result && result.type === "open-dropdown") {
        return result;
      }
      sendMidiMessage(component);
      emit("update");
    }
  }

  function handleDragInteraction(
    component: PlacedItem,
    world: { x: number; y: number }
  ) {
    const relativeX = world.x - component.x;
    const relativeY = world.y - component.y;

    if (component.type === "slider") {
      const sliderPercentage = Math.max(
        0,
        Math.min(1, 1 - (relativeY - 2) / (gridSize - 4))
      );
      const { min, max } = getAdjustedValue(component.config);
      const newValue = Math.round(min + sliderPercentage * (max - min));
      if (newValue !== component.config.currentValue) {
        component.config.currentValue = newValue;
        sendMidiMessage(component);
        emit("update");
      }
    } else if (component.type === "rotary") {
      const centerX = gridSize / 2;
      const centerY = gridSize / 2;
      let angle = Math.atan2(relativeY - centerY, relativeX - centerX);
      const normalizedAngle = Math.max(
        0,
        Math.min(1, (angle + Math.PI * 0.75) / (Math.PI * 1.5))
      );
      const { min, max } = getAdjustedValue(component.config);
      const newValue = Math.round(min + normalizedAngle * (max - min));
      if (newValue !== component.config.currentValue) {
        component.config.currentValue = newValue;
        sendMidiMessage(component);
        emit("update");
      }
    }
  }

  return { handleComponentInteraction, handleDragInteraction };
}
