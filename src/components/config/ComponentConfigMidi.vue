<template>
  <div class="midi-section">
    <h5>Configuration MIDI</h5>
    <div class="config-row">
      <label class="config-row__label">Contrôleur MIDI:</label>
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
          aria-label="Numéro de contrôleur MIDI (0-127)"
          @input="onInput($event)"
          @blur="onBlur()"
        />
      </div>
      <div v-if="inputError" class="input-error">{{ inputError }}</div>
      <output
        v-if="isCCConflict"
        class="cc-warning"
        aria-live="polite"
        style="color: #b44; margin-top: 6px"
        >⚠ CC déjà utilisé par un autre composant</output
      >
    </div>

    <!-- Name moved to header; removed duplicate name field -->
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
type Controller = { cc: number; name: string };
const props = defineProps<{
  selectedComponent?: any;
  controllers?: Controller[];
  usedCcsCounts?: Record<number, number> | { [k: string]: number };
  updateProperty: (k: string, v: any) => void;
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
  if (rawInput.value === "") return "Valeur requise";
  const v = Number.parseInt(rawInput.value, 10);
  if (Number.isNaN(v)) return "Doit être un nombre";
  if (v < 0 || v > 127) return "Doit être entre 0 et 127";
  return "";
});

const isCCConflict = computed(() => {
  const cc = ccNumber.value;
  if (!props.selectedComponent) return false;
  const cnt = props.usedCcsCounts
    ? (props.usedCcsCounts as any)[String(cc)] ||
      (props.usedCcsCounts as any)[cc]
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
  margin-left: 130px;
  margin-top: 4px;
}

.cc-prefix {
  font-size: 12px;
  font-weight: 600;
  margin-right: 6px;
}
</style>
