import { computed, Ref } from "vue";
import { usePlacementStore } from "../stores/usePlacementStore";

/**
 * Composable that encapsulates the computed properties and update helpers for
 * the ComponentConfig presentation layer.
 *
 * It accepts a reactive reference to the selected component (can be a prop or a
 * store-derived ref) and an update callback that performs the actual mutation.
 * The update callback should accept (property, value) or (updatedComponent) depending
 * on the integration. To stay compatible with the current app we expect the
 * update callback to behave like `emit('update', updatedComponent)` if you pass
 * the parent emitter.
 */
export function useComponentConfigProps(selectedComponentRef: Ref<any | null>) {
  const store = usePlacementStore();
  const getConfig = () => selectedComponentRef.value?.config || {};

  const updateProperty = (property: string, value: any) => {
    const id = selectedComponentRef.value?.config?.id;
    if (!id) return;
    store.updateComponentProperty(id, property, value);
  };

  const currentValue = computed({
    get: () => getConfig().currentValue ?? 0,
    set: (v: any) => updateProperty("currentValue", parseInt(v)),
  });

  const min = computed({
    get: () => getConfig().min ?? 0,
    set: (v: any) => updateProperty("min", parseInt(v)),
  });

  const max = computed({
    get: () => getConfig().max ?? 127,
    set: (v: any) => updateProperty("max", parseInt(v)),
  });

  const offset = computed({
    get: () => getConfig().offset ?? 0,
    set: (v: any) => updateProperty("offset", parseInt(v)),
  });

  const bg = computed({
    get: () => getConfig().bg ?? "#007bff",
    set: (v: any) => updateProperty("bg", v),
  });

  const items = computed({
    get: () => getConfig().items ?? [],
    set: (v: any) => updateProperty("items", v),
  });

  const selectedIndex = computed({
    get: () => getConfig().selectedIndex ?? 0,
    set: (v: any) => updateProperty("selectedIndex", parseInt(v)),
  });

  const valueOn = computed({
    get: () => getConfig().valueOn ?? 127,
    set: (v: any) => updateProperty("valueOn", parseInt(v)),
  });

  const valueOff = computed({
    get: () => getConfig().valueOff ?? 0,
    set: (v: any) => updateProperty("valueOff", parseInt(v)),
  });

  const pressed = computed({
    get: () => getConfig().pressed ?? 127,
    set: (v: any) => updateProperty("pressed", parseInt(v)),
  });

  const defaultVal = computed({
    get: () => getConfig().default ?? 0,
    set: (v: any) => updateProperty("default", parseInt(v)),
  });

  const ccNumber = computed({
    get: () => getConfig().ccNumber ?? 1,
    set: (v: any) => updateProperty("ccNumber", parseInt(v)),
  });

  const componentName = computed({
    get: () => getConfig().name ?? "",
    set: (v: any) => updateProperty("name", v),
  });

  const locked = computed({
    get: () => getConfig().locked ?? false,
    set: (v: any) => updateProperty("locked", !!v),
  });

  const groupName = computed({
    get: () => getConfig().group ?? "",
    set: (v: any) => updateProperty("group", v),
  });

  const isCCConflict = computed(() => {
    return false;
  });

  const updateDropdownItem = (index: number, field: string, value: any) => {
    const curItems = getConfig().items ? [...getConfig().items] : [];
    const existing = curItems[index] || { label: "", value: 0 };
    const parsed = field === "value" ? parseInt(value) || 0 : value;
    curItems[index] = { ...existing, [field]: parsed };
    updateProperty("items", curItems);
  };

  const addDropdownOption = () => {
    const curItems = getConfig().items ? [...getConfig().items] : [];
    curItems.push({ label: `Option ${curItems.length + 1}`, value: 0 });
    updateProperty("items", curItems);
  };

  const removeDropdownOption = (index: number) => {
    const curItems = getConfig().items ? [...getConfig().items] : [];
    if (curItems.length <= 1) return;
    curItems.splice(index, 1);
    let newSelectedIndex = getConfig().selectedIndex || 0;
    if (newSelectedIndex >= curItems.length)
      newSelectedIndex = curItems.length - 1;
    const id = selectedComponentRef.value?.config?.id;
    if (!id) return;
    store.updateComponentProperty(id, "items", curItems);
    store.updateComponentProperty(id, "selectedIndex", newSelectedIndex);
  };

  return {
    currentValue,
    min,
    max,
    offset,
    bg,
    items,
    selectedIndex,
    valueOn,
    valueOff,
    pressed,
    defaultVal,
    ccNumber,
    componentName,
    locked,
    groupName,
    isCCConflict,
    updateProperty,
    updateDropdownItem,
    addDropdownOption,
    removeDropdownOption,
  };
}

export default useComponentConfigProps;
