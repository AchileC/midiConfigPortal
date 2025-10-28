import { Ref } from 'vue';

const autosaveKey = 'midi-config-portal:autosave';

export function usePersistence(placedItems: Ref<any[]>, nextId: Ref<number>, computeUsedCCs: () => void, saveToHistory: () => void) {
  const validateConfig = (data: any) => {
    const errors: string[] = [];
    if (!data || typeof data !== 'object') {
      errors.push('Le fichier doit contenir un objet JSON.');
      return errors;
    }
    if (!Array.isArray(data.placedItems)) {
      errors.push('Propriété `placedItems` manquante ou non-tableau.');
    } else {
      for (const [idx, it] of data.placedItems.entries()) {
        if (!it.type) errors.push(`Item #${idx} : type manquant.`);
        if (typeof it.x !== 'number' || typeof it.y !== 'number') errors.push(`Item #${idx} : x/y invalides.`);
        if (!it.config || typeof it.config !== 'object') errors.push(`Item #${idx} : config manquante.`);
        else {
          if (typeof it.config.id !== 'number') errors.push(`Item #${idx} : config.id manquant ou non-number.`);
          if (typeof it.config.ccNumber !== 'number') errors.push(`Item #${idx} : config.ccNumber manquant ou non-number.`);
        }
      }
    }
    return errors;
  };

  const exportToJSON = () => {
    const data = { version: '1.0', placedItems: placedItems.value, nextId: nextId.value, timestamp: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `midi-config-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const importFromFile = async (file: File) => {
    const text = await file.text();
    const data = JSON.parse(text);
    const errors = validateConfig(data);
    if (errors.length) return { ok: false, errors };
    placedItems.value = data.placedItems;
    nextId.value = data.nextId || (Math.max(...data.placedItems.map((item: any) => item.config?.id || 0)) + 1);
    computeUsedCCs();
    saveToHistory();
    return { ok: true };
  };

  const restoreFromAutosave = () => {
    const raw = localStorage.getItem(autosaveKey);
    if (!raw) return { ok: false, reason: 'no-autosave' };
    try {
      const data = JSON.parse(raw);
      const errors = validateConfig(data);
      if (errors.length) return { ok: false, errors };
      placedItems.value = data.placedItems;
      nextId.value = data.nextId || (Math.max(...data.placedItems.map((item: any) => item.config?.id || 0)) + 1);
      computeUsedCCs();
      saveToHistory();
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: 'parse-error', error: e };
    }
  };

  return { validateConfig, exportToJSON, importFromFile, restoreFromAutosave };
}

export default usePersistence;
