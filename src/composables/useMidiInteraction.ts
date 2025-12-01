import { ref } from "vue";
import { useMidi } from "./useMidi";
import type { PlacedItem } from "@/types/config";

export function useMidiInteraction() {
  const { midiState, sendControlChange, sendProgramChange } = useMidi();

  const flashedIds: Record<number, boolean> = {};

  function flashComponentByCC(ccNumber: number, placedItems: PlacedItem[]) {
    for (const item of placedItems) {
      if (item?.config?.ccNumber === ccNumber) {
        flashedIds[item.config.id] = true;
        setTimeout(() => {
          delete flashedIds[item.config.id];
        }, 300);
      }
    }
  }

  function sendMidiMessage(component: PlacedItem) {
    if (!component || !midiState.selectedOutput) return;
    const { config, type } = component;
    let midiValue = 0;

    switch (type) {
      case "slider":
      case "rotary": {
        const currentValue = Number(
          "currentValue" in config ? config.currentValue : 0
        );
        midiValue = Math.round(currentValue);
        break;
      }
      case "dropdown": {
        if (
          "items" in config &&
          "selectedIndex" in config &&
          Array.isArray(config.items)
        ) {
          const selectedIndex = config.selectedIndex as number;
          const sel = config.items[selectedIndex];
          const base = sel && typeof sel.value === "number" ? sel.value : 0;
          midiValue = Math.max(0, Math.min(127, base));
        }

        const messageType = (config as any).messageType;
        if (messageType === "pc") {
          sendProgramChange(midiValue);
          return;
        }
        break;
      }
      case "button": {
        if ("isPressed" in config && "pressed" in config) {
          const isPressed = config.isPressed as boolean;
          const pressed = config.pressed as number;
          midiValue = isPressed ? pressed || 127 : 0;
        }
        break;
      }
      case "toggle_button": {
        if (
          "isToggled" in config &&
          "valueOn" in config &&
          "valueOff" in config
        ) {
          const isToggled = config.isToggled as boolean;
          const valueOn = config.valueOn as number;
          const valueOff = config.valueOff as number;
          midiValue = isToggled ? valueOn || 127 : valueOff || 0;
        }
        break;
      }
      case "label":
        return;
      default:
        midiValue = 0;
    }

    if (config.ccNumber !== undefined) {
      sendControlChange(config.ccNumber, midiValue);
    }
  }

  function midiInHandler(
    ev: CustomEvent<{ ccNumber?: number }>,
    placedItems: PlacedItem[]
  ) {
    try {
      const d = ev && ev.detail ? ev.detail : {};
      if (d && typeof d.ccNumber === "number")
        flashComponentByCC(d.ccNumber, placedItems);
    } catch (e) {}
  }

  return { flashedIds, sendMidiMessage, midiInHandler, flashComponentByCC };
}
