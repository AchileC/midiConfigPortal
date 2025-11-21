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
  /**
   * Récupère la liste de tous les presets disponibles
   */
  const getPresets = (): Preset[] => {
    return presets;
  };

  /**
   * Charge un preset par son ID
   * Valide le preset avant de l'appliquer
   * Enregistre l'action dans l'historique pour permettre Undo/Redo
   */
  const loadPreset = (presetId: string): { ok: boolean; errors?: string[] } => {
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) {
      return { ok: false, errors: ["Preset non trouvé"] };
    }

    // Validation du preset avec le schéma JSON
    const valid = validate(preset.config) as boolean;
    if (!valid) {
      const errors = validate.errors?.map((e) => {
        const dataPath = (e as any).instancePath || (e as any).dataPath || "";
        return `${dataPath} ${e.message}`.trim();
      });
      return { ok: false, errors: errors || ["Preset invalide"] };
    }

    // Remplacement de la configuration actuelle
    const typed = preset.config as MidiConfigExport;
    placedItems.value = JSON.parse(
      JSON.stringify(typed.placedItems)
    ) as PlacedItem[];
    nextId.value =
      typed.nextId ??
      Math.max(...typed.placedItems.map((item: any) => item.config?.id ?? 0)) +
        1;

    // Mise à jour des CCs utilisés et sauvegarde dans l'historique
    computeUsedCCs();
    saveToHistory();

    return { ok: true };
  };

  /**
   * Récupère un preset spécifique par son ID
   */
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
