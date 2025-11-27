import { Ref } from "vue";
import { presets, Preset } from "@/lib/presets";
import type { MidiConfigExport, PlacedItem } from "@/types/config";
import Ajv, { type ErrorObject } from "ajv";
import addFormats from "ajv-formats";
import schema from "../../schema/config-schema.json";

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);
const validate = ajv.compile(schema as object);

export function usePresets(
  placedItems: Ref<PlacedItem[]>,
  nextId: Ref<number>,
  computeUsedCCs: () => void,
  saveToHistory: () => void
) {
  const loadPreset = (presetId: string): { ok: boolean; errors?: string[] } => {
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) {
      return { ok: false, errors: ["Preset non trouvé"] };
    }

    const valid = validate(preset.config) as boolean;
    if (!valid) {
      const errors = validate.errors?.map((e) => {
        const dataPath = e.instancePath || "";
        return `${dataPath} ${e.message}`.trim();
      });
      return { ok: false, errors: errors || ["Preset invalide"] };
    }

    const typed = preset.config as MidiConfigExport;
    placedItems.value = JSON.parse(
      JSON.stringify(typed.placedItems)
    ) as PlacedItem[];
    nextId.value =
      typed.nextId ??
      Math.max(...typed.placedItems.map((item) => item.config?.id ?? 0)) + 1;

    computeUsedCCs();
    saveToHistory();

    return { ok: true };
  };

  return {
    loadPreset,
  };
}

export default usePresets;
