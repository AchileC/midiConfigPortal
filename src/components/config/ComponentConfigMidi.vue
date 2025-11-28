<template>
  <div class="midi-section">
    <h5>Attributes</h5>
    <div class="config-row">
      <label class="config-row__label">Midi CC:</label>
      <div style="display: flex; align-items: center; gap: 6px">
        <span class="cc-prefix">CC-</span>
        <input
          v-model="rawInput"
          type="number"
          class="config-row__input midi-cc-input"
          :disabled="locked"
          min="0"
          max="127"
          step="1"
          aria-label="MIDI Controller Number (0-127)"
          @input="onInput($event)"
          @blur="onBlur()"
        />
      </div>
    </div>
    <div v-if="inputError" class="input-error">{{ inputError }}</div>
    <div v-if="isCCConflict" class="cc-warning">
      ⚠ CC already used by another component
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { PlacedItem } from "@/types/config";
type Controller = { cc: number; name: string };
const props = defineProps<{
  selectedComponent?: PlacedItem | null;
  controllers?: Controller[];
  usedCcsCounts?: Record<number, number> | { [k: string]: number };
  updateProperty: (k: string, v: unknown) => void;
}>();
const emit = defineEmits(["update"]);

const ccNumber = computed(() => {
  const v = props.selectedComponent?.config?.ccNumber;
  return typeof v === "number" ? v : 0;
});
const componentName = computed(
  () => props.selectedComponent?.config?.name || ""
);
const locked = computed(() => props.selectedComponent?.config?.locked || false);

const rawInput = ref(String(ccNumber.value ?? 0));
watch(ccNumber, (nv: number) => {
  rawInput.value = String(nv ?? 0);
});

const inputError = computed(() => {
  if (locked.value) return "";
  if (rawInput.value === "") return "Value required";
  const v = Number.parseInt(rawInput.value, 10);
  if (Number.isNaN(v)) return "Must be a number";
  if (v < 0 || v > 127) return "Must be between 0 and 127";
  return "";
});

const isCCConflict = computed(() => {
  const cc = ccNumber.value;
  if (!props.selectedComponent) return false;
  const cnt = props.usedCcsCounts
    ? (props.usedCcsCounts as Record<string, number>)[String(cc)] ?? 0
    : 0;
  return cnt > 1;
});

function onInput(e: Event) {
  rawInput.value = (e.target as HTMLInputElement).value;
}

function onBlur() {
  let v = Number.parseInt(rawInput.value, 10);
  if (Number.isNaN(v)) v = 0;
  if (v < 0) v = 0;
  if (v > 127) v = 127;
  rawInput.value = String(v);
  props.updateProperty("ccNumber", v);
}

function onNameChange(e: Event) {
  props.updateProperty("name", (e.target as HTMLInputElement).value);
}
</script>

<style scoped>
.midi-section {
  margin-top: 12px;
}
.config-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.config-row__label {
  width: 130px;
}

.midi-cc-input {
  width: 88px;
}

.input-error {
  color: #b44;
  font-size: 12px;
  margin-top: 4px;
}

.cc-warning {
  color: #b44;
  font-size: 12px;
  margin-top: 4px;
  margin-bottom: 4px;
}

.cc-prefix {
  font-size: 12px;
  font-weight: 600;
  margin-right: 6px;
}
</style>
