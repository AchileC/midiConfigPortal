import { ref } from "vue";
import { useMidi } from "./useMidi";
import type { PlacedItem } from "@/types/config";

export function useMidiInteraction() {
  const { midiState, sendControlChange } = useMidi();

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
    const { config } = component;
    let midiValue = 0;

    const midiCalculators: Record<string, () => number> = {
      slider: () => {
        // La valeur MIDI envoyée est directement currentValue (dans la plage min-max)
        // L'offset n'affecte que l'affichage, pas la valeur MIDI
        const currentValue = Number(config.currentValue || 0);
        return Math.round(currentValue);
      },
      rotary: () => {
        // La valeur MIDI envoyée est directement currentValue (dans la plage min-max)
        // L'offset n'affecte que l'affichage, pas la valeur MIDI
        const currentValue = Number(config.currentValue || 0);
        return Math.round(currentValue);
      },
      dropdown: () => {
        const sel = config.items?.[config.selectedIndex];
        const base = sel && typeof sel.value === "number" ? sel.value : 0;
        // Ne pas ajouter l'offset pour l'envoi MIDI (offset est pour l'affichage uniquement)
        const v = Math.max(0, Math.min(127, base));
        return v;
      },
      button: () => (config.isPressed ? config.pressed || 127 : 0),
      toggle_button: () =>
        config.isToggled ? config.valueOn || 127 : config.valueOff || 0,
    };

    const calculator = midiCalculators[component.type];
    if (calculator) midiValue = calculator();
    else midiValue = config.currentValue || 0;

    sendControlChange(config.ccNumber, midiValue);
  }

  function midiInHandler(ev: any, placedItems: PlacedItem[]) {
    try {
      const d = ev && ev.detail ? ev.detail : {};
      if (d && typeof d.ccNumber === "number")
        flashComponentByCC(d.ccNumber, placedItems);
    } catch (e) {}
  }

  return { flashedIds, sendMidiMessage, midiInHandler, flashComponentByCC };
}
