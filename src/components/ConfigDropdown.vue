<template>
  <div class="config-type-dropdown">
    <div class="config-row">
      <label class="config-row__label">Options:</label>
    </div>

    <div class="dropdown-options">
      <div
        v-for="(item, index) in itemsProp"
        :key="index"
        class="dropdown-option"
      >
        <input
          :value="item.label"
          type="text"
          placeholder="Label"
          class="option-input"
          :disabled="locked"
          @input="onItemChange(index, 'label', ($event.target as HTMLInputElement).value)"
        />
        <input
          :value="item.value"
          type="number"
          class="option-input option-input--value"
          :disabled="locked"
          min="0"
          max="127"
          @input="onItemChange(index, 'value', ($event.target as HTMLInputElement).value)"
        />
        <button
          v-if="itemsProp.length > 1"
          class="btn btn--remove-option"
          :disabled="locked"
          @click="removeOption(index)"
        >
          ✕
        </button>
      </div>

      <button class="btn btn--add-option" :disabled="locked" @click="addOption">
        + Ajouter option
      </button>
    </div>

    <div class="config-row">
      <label class="config-row__label">Sélectionné:</label>
      <select
        :value="selectedIndexProp"
        class="config-row__input"
        :disabled="locked"
  @change="onSelectedChange(($event.target as HTMLSelectElement).value)"
      >
        <option v-for="(item, index) in itemsProp" :key="index" :value="index">
          {{ item.label }}
        </option>
      </select>
    </div>

    <div class="config-row">
      <label class="config-row__label">Offset:</label>
      <input
        :value="offset"
        type="number"
        class="config-row__input"
        min="-127"
        max="127"
        :disabled="locked"
  @change="onChange('offset', ($event.target as HTMLInputElement).value)"
      />
    </div>

    <div class="config-row">
      <label class="config-row__label">Couleur (bg):</label>
      <input
        :value="bg"
        type="color"
        class="config-row__input config-row__input--color"
        :disabled="locked"
  @change="onChange('bg', ($event.target as HTMLInputElement).value)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
type DropdownItem = { label: string; value: number };

const props = defineProps<{
  items?: DropdownItem[];
  selectedIndex?: number;
  offset?: number;
  bg?: string;
  locked?: boolean;
}>();

const emit = defineEmits<{
  (e: "update:items", v: DropdownItem[]): void;
  (e: "update:selectedIndex", v: number): void;
  (e: "update:offset", v: number): void;
  (e: "update:bg", v: string): void;
}>();

const itemsProp: DropdownItem[] = props.items || [];
const selectedIndexProp: number = props.selectedIndex || 0;

const onItemChange = (index: number, field: string, val: any) => {
  const copy = itemsProp.slice();
  const existing = copy[index] || { label: "", value: 0 };
  const parsed = field === "value" ? parseInt(String(val), 10) || 0 : val;
  copy[index] = { ...existing, [field]: parsed } as DropdownItem;
  emit("update:items", copy);
};

const addOption = () => {
  const copy = itemsProp.slice();
  copy.push({ label: `Option ${copy.length + 1}`, value: 0 });
  emit("update:items", copy);
};

const removeOption = (index: number) => {
  if (itemsProp.length <= 1) return;
  const copy = itemsProp.slice();
  copy.splice(index, 1);
  let newSelected = selectedIndexProp;
  if (newSelected >= copy.length) newSelected = copy.length - 1;
  emit("update:items", copy);
  emit("update:selectedIndex", newSelected);
};

const onSelectedChange = (val: any) => {
  const v = parseInt(String(val), 10) || 0;
  emit("update:selectedIndex", v);
};

const onChange = (field: string, val: any) => {
  if (field === "bg") {
    emit("update:bg", String(val));
    return;
  }
  const parsed = parseInt(String(val), 10) || 0;
  emit("update:offset", parsed);
};
</script>
