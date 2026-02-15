import { getAdjustedValue } from "@/lib/canvasDrawUtils";
import type { PlacedItem } from "@/types/config";

export function useComponentInteractions(options: {
  sendMidiMessage: (c: PlacedItem) => void;
  emit: (...args: any[]) => void;
  gridSize: number;
}) {
  const { sendMidiMessage, emit, gridSize } = options;

  const rotaryDragState = new Map<
    number,
    { startY: number; startValue: number; zeroDetentActive: boolean }
  >();

  function handleComponentInteraction(
    component: PlacedItem,
    worldX: number,
    worldY: number
  ) {
    const { config } = component;
    const relativeX = worldX - component.x;
    const relativeY = worldY - component.y;

    const interactions: Record<string, () => unknown> = {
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

        const componentId = config.id;
        const startValue = Number(config.currentValue);
        rotaryDragState.set(componentId, {
          startY: worldY,
          startValue: Number.isFinite(startValue) ? startValue : 0,
          zeroDetentActive: false,
        });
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

    const interaction = interactions[component.type];
    if (interaction) {
      const result = interaction();
      if (
        result &&
        typeof result === "object" &&
        (result as Record<string, unknown>).type === "open-dropdown"
      ) {
        return result as {
          type: "open-dropdown";
          component: PlacedItem;
          worldX: number;
          worldY: number;
        };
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

      const componentId = component.config.id;

      if (!rotaryDragState.has(componentId)) {
        const startValue = Number(component.config.currentValue);
        rotaryDragState.set(componentId, {
          startY: world.y,
          startValue: Number.isFinite(startValue) ? startValue : 0,
          zeroDetentActive: false,
        });
      }

      const dragState = rotaryDragState.get(componentId)!;

      const SENSITIVITY = 200;
      const deltaY = dragState.startY - world.y;
      const { min, max } = getAdjustedValue(component.config);
      const range = max - min;
      const deltaValue = (deltaY / SENSITIVITY) * range;

      let newValue = Math.round(
        Math.max(min, Math.min(max, dragState.startValue + deltaValue))
      );

      if (min === 0) {
        const ZERO_DETENT_ENTER = 2;
        const ZERO_DETENT_RELEASE = 4;

        if (dragState.zeroDetentActive) {
          if (newValue <= ZERO_DETENT_RELEASE) {
            newValue = 0;
          } else {
            dragState.zeroDetentActive = false;
          }
        } else if (newValue <= ZERO_DETENT_ENTER) {
          newValue = 0;
          dragState.zeroDetentActive = true;
        }
      }

      if (newValue !== component.config.currentValue) {
        component.config.currentValue = newValue;
        sendMidiMessage(component);
        emit("update");
      }
    }
  }

  function clearRotaryDragState(componentId?: number) {
    if (componentId !== undefined) {
      rotaryDragState.delete(componentId);
    } else {
      rotaryDragState.clear();
    }
  }

  return {
    handleComponentInteraction,
    handleDragInteraction,
    clearRotaryDragState,
  };
}
