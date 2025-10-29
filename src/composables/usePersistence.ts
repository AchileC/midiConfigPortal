import { Ref } from "vue";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import schema from "../../schema/config-schema.json";
import type { MidiConfigExport, PlacedItem } from "@/types/config";

const autosaveKey = "midi-config-portal:autosave";

const ajv = new Ajv({ allErrors: true } as any);
addFormats(ajv);
const validate = ajv.compile(schema as object);

export function usePersistence(
  placedItems: Ref<any[]>,
  nextId: Ref<number>,
  computeUsedCCs: () => void,
  saveToHistory: () => void
) {
  const formatAjvErrors = (errors: any[] | null | undefined) => {
    if (!errors) return [] as string[];
    return errors.map((e) => {
      const dataPath = (e as any).instancePath || (e as any).dataPath || "";
      return `${dataPath} ${e.message}`.trim();
    });
  };

  const validateConfig = (data: any) => {
    const valid = validate(data) as boolean;
    if (valid) return [] as string[];
    return formatAjvErrors(validate.errors);
  };

  const exportToJSON = () => {
    const data: MidiConfigExport = {
      version: "1.0",
      placedItems: placedItems.value,
      nextId: nextId.value,
      timestamp: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `midi-config-${
      new Date().toISOString().split("T")[0]
    }.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const importFromFile = async (file: File) => {
    const text = await file.text();
    let data: any;
    try {
      data = JSON.parse(text);
    } catch (e) {
      return { ok: false, errors: ["Fichier JSON invalide"] };
    }

    const valid = validate(data) as boolean;
    if (!valid) {
      return { ok: false, errors: formatAjvErrors(validate.errors) };
    }

    const typed = data as MidiConfigExport;
    placedItems.value = typed.placedItems as PlacedItem[];
    nextId.value =
      typed.nextId ??
      Math.max(...typed.placedItems.map((item: any) => item.config?.id ?? 0)) +
        1;
    computeUsedCCs();
    saveToHistory();
    return { ok: true };
  };

  const restoreFromAutosave = () => {
    const raw = localStorage.getItem(autosaveKey);
    if (!raw) return { ok: false, reason: "no-autosave" };
    try {
      const data = JSON.parse(raw);
      const valid = validate(data) as boolean;
      if (!valid)
        return { ok: false, errors: formatAjvErrors(validate.errors) };
      const typed = data as MidiConfigExport;
      placedItems.value = typed.placedItems as PlacedItem[];
      nextId.value =
        typed.nextId ??
        Math.max(
          ...typed.placedItems.map((item: any) => item.config?.id ?? 0)
        ) + 1;
      computeUsedCCs();
      saveToHistory();
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: "parse-error", error: e };
    }
  };

  return { validateConfig, exportToJSON, importFromFile, restoreFromAutosave };
}

export default usePersistence;
