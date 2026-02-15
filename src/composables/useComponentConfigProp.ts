import { computed, Ref } from "vue";
import { usePlacementStore } from "@/stores/usePlacementStore";
import type { PlacedItem, ConfigItem } from "@/types/config";

export function useComponentConfigProps(
  selectedComponentRef: Ref<PlacedItem | null>
) {
  const store = usePlacementStore();
  const getConfig = (): Partial<ConfigItem> =>
    selectedComponentRef.value?.config || ({} as Partial<ConfigItem>);

  const updateProperty = (property: string, value: unknown) => {
    const id = selectedComponentRef.value?.config?.id;
    if (!id) return;
    store.updateComponentProperty(id, property, value);
  };

  const currentValue = computed({
    get: () => getConfig().currentValue ?? 0,
    set: (v: unknown) => updateProperty("currentValue", parseInt(String(v))),
  });

  const min = computed({
    get: () => getConfig().min ?? 0,
    set: (v: unknown) => updateProperty("min", parseInt(String(v))),
  });

  const max = computed({
    get: () => getConfig().max ?? 127,
    set: (v: unknown) => updateProperty("max", parseInt(String(v))),
  });

  const offset = computed({
    get: () => getConfig().offset ?? 0,
    set: (v: unknown) => updateProperty("offset", parseInt(String(v))),
  });

  const bg = computed({
    get: () => getConfig().bg ?? "#007bff",
    set: (v: unknown) => updateProperty("bg", String(v)),
  });

  const items = computed({
    get: () => getConfig().items ?? [],
    set: (v: unknown) => updateProperty("items", v as unknown),
  });

  const selectedIndex = computed({
    get: () => getConfig().selectedIndex ?? 0,
    set: (v: unknown) => updateProperty("selectedIndex", parseInt(String(v))),
  });

  const valueOn = computed({
    get: () => getConfig().valueOn ?? 127,
    set: (v: unknown) => updateProperty("valueOn", parseInt(String(v))),
  });

  const valueOff = computed({
    get: () => getConfig().valueOff ?? 0,
    set: (v: unknown) => updateProperty("valueOff", parseInt(String(v))),
  });

  const pressed = computed({
    get: () => getConfig().pressed ?? 127,
    set: (v: unknown) => updateProperty("pressed", parseInt(String(v))),
  });

  const defaultVal = computed({
    get: () => getConfig().default ?? 0,
    set: (v: unknown) => updateProperty("default", parseInt(String(v))),
  });

  const ccNumber = computed({
    get: () => getConfig().ccNumber ?? 1,
    set: (v: unknown) => updateProperty("ccNumber", parseInt(String(v))),
  });

  const componentName = computed({
    get: () => getConfig().name ?? "",
    set: (v: unknown) => updateProperty("name", String(v)),
  });

  const locked = computed({
    get: () => getConfig().locked ?? false,
    set: (v: unknown) => updateProperty("locked", !!v),
  });

  const groupName = computed({
    get: () => getConfig().group ?? "",
    set: (v: unknown) => updateProperty("group", String(v)),
  });

  const text = computed({
    get: () => getConfig().text ?? "Label",
    set: (v: unknown) => updateProperty("text", String(v)),
  });

  const textColor = computed({
    get: () => getConfig().textColor ?? "#000000",
    set: (v: unknown) => updateProperty("textColor", String(v)),
  });

  const fontSize = computed({
    get: () => getConfig().fontSize ?? 14,
    set: (v: unknown) => updateProperty("fontSize", parseInt(String(v))),
  });

  const titleFontSize = computed({
    get: () => (getConfig() as Record<string, unknown>).titleFontSize ?? 12,
    set: (v: unknown) =>
      updateProperty("titleFontSize", Number.parseInt(String(v), 10) || 12),
  });

  const isCCConflict = computed(() => {
    return false;
  });

  const updateDropdownItem = (index: number, field: string, value: unknown) => {
    const curItems = getConfig().items
      ? [
          ...(getConfig()
            .items as unknown as import("@/types/config.d").DropdownItem[]),
        ]
      : [];
    const existing = curItems[index] || { label: "", value: 0 };
    const parsed = field === "value" ? parseInt(String(value)) || 0 : value;
    curItems[index] = { ...existing, [field]: parsed };
    updateProperty("items", curItems);
  };

  const addDropdownOption = () => {
    const curItems = getConfig().items
      ? [
          ...(getConfig()
            .items as unknown as import("@/types/config.d").DropdownItem[]),
        ]
      : [];
    curItems.push({ label: `Option ${curItems.length + 1}`, value: 0 });
    updateProperty("items", curItems);
  };

  const removeDropdownOption = (index: number) => {
    const curItems = getConfig().items
      ? [
          ...(getConfig()
            .items as unknown as import("@/types/config.d").DropdownItem[]),
        ]
      : [];
    if (curItems.length <= 1) return;
    curItems.splice(index, 1);
    let newSelectedIndex = Number(getConfig().selectedIndex) || 0;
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
    text,
    textColor,
    fontSize,
    titleFontSize,
    isCCConflict,
    updateProperty,
    updateDropdownItem,
    addDropdownOption,
    removeDropdownOption,
  };
}

export default useComponentConfigProps;
