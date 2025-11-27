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
        if (!("currentValue" in config)) return;
        const heightCells = config.heightCells || 1;
        const totalHeight = gridSize * heightCells;
        const sliderY = Math.max(2, Math.min(totalHeight - 2, relativeY));
        const sliderPercentage = 1 - (sliderY - 2) / (totalHeight - 4);
        const { min, max } = getAdjustedValue(config);
        config.currentValue = Math.round(min + sliderPercentage * (max - min));
      },
      rotary: () => {
        if (!("currentValue" in config)) return;
        const widthCells = config.widthCells || 1;
        const heightCells = config.heightCells || 1;
        const totalWidth = gridSize * widthCells;
        const totalHeight = gridSize * heightCells;
        const centerX = totalWidth / 2;
        const centerY = totalHeight / 2;
        // Calcul de l'angle par rapport au centre
        let angle = Math.atan2(relativeY - centerY, relativeX - centerX);
        // Normalisation pour démarrer à 135° (Math.PI * 0.75)
        angle = angle - Math.PI * 0.75;
        if (angle < 0) angle += Math.PI * 2;
        // Limiter à la plage 0 à 270° (Math.PI * 1.5)
        if (angle > Math.PI * 1.5) angle = Math.PI * 1.5;
        const rotaryPercentage = angle / (Math.PI * 1.5);
        const { min, max } = getAdjustedValue(config);
        config.currentValue = Math.round(min + rotaryPercentage * (max - min));
      },
      dropdown: () => {
        return { type: "open-dropdown", component, worldX, worldY };
      },
      button: () => {
        if (!("isPressed" in config)) return;
        config.isPressed = true;
        setTimeout(() => {
          config.isPressed = false;
          sendMidiMessage(component);
        }, 100);
      },
      toggle_button: () => {
        if (!("isToggled" in config)) return;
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
      if (!("currentValue" in component.config)) return;
      const heightCells = component.config.heightCells || 1;
      const totalHeight = gridSize * heightCells;
      const sliderPercentage = Math.max(
        0,
        Math.min(1, 1 - (relativeY - 2) / (totalHeight - 4))
      );
      const { min, max } = getAdjustedValue(component.config);
      const newValue = Math.round(min + sliderPercentage * (max - min));
      if (newValue !== component.config.currentValue) {
        component.config.currentValue = newValue;
        sendMidiMessage(component);
        emit("update");
      }
    } else if (component.type === "rotary") {
      if (!("currentValue" in component.config)) return;
      const widthCells = component.config.widthCells || 1;
      const heightCells = component.config.heightCells || 1;
      const totalWidth = gridSize * widthCells;
      const totalHeight = gridSize * heightCells;
      const centerX = totalWidth / 2;
      const centerY = totalHeight / 2;
      let angle = Math.atan2(relativeY - centerY, relativeX - centerX);
      // Normalisation pour démarrer à 135° (Math.PI * 0.75)
      angle = angle - Math.PI * 0.75;
      if (angle < 0) angle += Math.PI * 2;
      // Limiter à la plage 0 à 270° (Math.PI * 1.5)
      const normalizedAngle = Math.max(0, Math.min(1, angle / (Math.PI * 1.5)));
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
