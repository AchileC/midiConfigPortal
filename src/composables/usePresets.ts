import { Ref } from "vue";
import { presets, Preset } from "@/lib/presets";
import type { MidiConfigExport, PlacedItem } from "@/types/config";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import schema from "../../schema/config-schema.json";

const ajv = new Ajv({ allErrors: true } as any);
addFormats(ajv);
const validate = ajv.compile(schema as object);

export function usePresets(
  placedItems: Ref<any[]>,
  nextId: Ref<number>,
  computeUsedCCs: () => void,
  saveToHistory: () => void
) {
  const getPresets = (): Preset[] => {
    return presets;
  };

  const loadPreset = (presetId: string): { ok: boolean; errors?: string[] } => {
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) {
      return { ok: false, errors: ["Preset non trouvé"] };
    }

    const valid = validate(preset.config) as boolean;
    if (!valid) {
      const errors = validate.errors?.map((e) => {
        const dataPath = (e as any).instancePath || (e as any).dataPath || "";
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
      Math.max(...typed.placedItems.map((item: any) => item.config?.id ?? 0)) +
        1;

    computeUsedCCs();
    saveToHistory();

    return { ok: true };
  };

  const getPresetById = (presetId: string): Preset | undefined => {
    return presets.find((p) => p.id === presetId);
  };

  return {
    getPresets,
    loadPreset,
    getPresetById,
  };
}

export default usePresets;
