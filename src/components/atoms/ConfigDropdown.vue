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
          @input="onLabelInput(index, $event)"
        />
        <input
          :value="item.value"
          type="number"
          class="option-input option-input--value"
          :disabled="locked"
          min="0"
          max="127"
          @input="onValueInput(index, $event)"
        />
        <button
          v-if="itemsProp.length > 1"
          class="btn btn--remove-option"
          :disabled="locked"
          @click="removeOption(index)"
        >
          <svg-icon type="mdi" :path="mdiClose" :size="14" />
        </button>
      </div>

      <button class="btn btn--add-option" :disabled="locked" @click="addOption">
        + Add option
      </button>
    </div>

    <div class="config-row">
      <label class="config-row__label">Selected:</label>
      <select
        :value="selectedIndexProp"
        class="config-row__input"
        :disabled="locked"
        @change="onSelectedChangeEvent($event)"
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
        @change="onOffsetChange($event)"
      />
    </div>

    <div class="config-row">
      <label class="config-row__label">Background:</label>
      <input
        :value="bg"
        type="color"
        class="config-row__input config-row__input--color"
        :disabled="locked"
        @change="onBgChange($event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { mdiClose } from "@mdi/js";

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

const itemsProp = computed<DropdownItem[]>(() => props.items ?? []);
const selectedIndexProp = computed<number>(() => props.selectedIndex ?? 0);

const onItemChange = (index: number, field: string, val: unknown) => {
  const copy = (itemsProp.value || []).slice();
  const existing = copy[index] || { label: "", value: 0 };
  const parsed =
    field === "value" ? Number.parseInt(String(val), 10) || 0 : String(val);
  copy[index] = { ...existing, [field]: parsed } as DropdownItem;
  emit("update:items", copy);
};

const addOption = () => {
  const copy = (itemsProp.value || []).slice();
  copy.push({ label: `Option ${copy.length + 1}`, value: 0 });
  emit("update:items", copy);
};

const removeOption = (index: number) => {
  if ((itemsProp.value || []).length <= 1) return;
  const copy = (itemsProp.value || []).slice();
  copy.splice(index, 1);
  let newSelected = selectedIndexProp.value;
  if (newSelected >= copy.length) newSelected = copy.length - 1;
  emit("update:items", copy);
  emit("update:selectedIndex", newSelected);
};

const onSelectedChange = (val: unknown) => {
  const v = Number.parseInt(String(val), 10) || 0;
  emit("update:selectedIndex", v);
};

const onChange = (field: string, val: unknown) => {
  if (field === "bg") {
    emit("update:bg", String(val));
    return;
  }
  const parsed = Number.parseInt(String(val), 10) || 0;
  emit("update:offset", parsed);
};

const onLabelInput = (index: number, e: Event) => {
  const target = e.target as HTMLInputElement | null;
  const val = target?.value ?? "";
  onItemChange(index, "label", val);
};

const onValueInput = (index: number, e: Event) => {
  const target = e.target as HTMLInputElement | null;
  const val = target?.value ?? "0";
  onItemChange(index, "value", val);
};

const onSelectedChangeEvent = (e: Event) => {
  const target = e.target as HTMLSelectElement | null;
  const val = target?.value ?? "0";
  onSelectedChange(val);
};

const onOffsetChange = (e: Event) => {
  const target = e.target as HTMLInputElement | null;
  const val = target?.value ?? "0";
  onChange("offset", val);
};

const onBgChange = (e: Event) => {
  const target = e.target as HTMLInputElement | null;
  const val = target?.value ?? "#000000";
  onChange("bg", val);
};
</script>

<style scoped>
.dropdown-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 6px;
  margin-bottom: 8px;
  margin-left: 0;
  width: 100%;
  max-width: 100%;
  padding-left: 0;
  box-sizing: border-box;
  overflow: visible;
}
.dropdown-option {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
}
.option-input {
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid #ccc;
  font-size: 12px;
  flex: 1 1 auto;
  min-width: 0;
}
.option-input--value {
  flex: 0 0 72px;
  min-width: 52px;
}
.btn {
  padding: 6px 10px;
  border-radius: 6px;
  cursor: pointer;
}
.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
