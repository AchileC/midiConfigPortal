<template>
  <div class="midi-section">
    <h5>Attributes</h5>

    <div v-if="isDropdown" class="config-row">
      <label class="config-row__label">Message Type:</label>
      <div class="message-type-options">
        <label class="message-type-option">
          <input
            type="radio"
            value="cc"
            :checked="messageType === 'cc'"
            :disabled="locked"
            @change="onMessageTypeChange('cc')"
          />
          <span>CC</span>
        </label>
        <label class="message-type-option">
          <input
            type="radio"
            value="pc"
            :checked="messageType === 'pc'"
            :disabled="locked"
            @change="onMessageTypeChange('pc')"
          />
          <span>PC</span>
        </label>
      </div>
    </div>

    <div v-if="messageType === 'cc'" class="config-row">
      <label class="config-row__label">{{ midiNumberLabel }}:</label>
      <div style="display: flex; align-items: center; gap: 6px">
        <span class="cc-prefix">{{ midiNumberPrefix }}</span>
        <input
          v-model="rawInput"
          type="number"
          class="config-row__input midi-cc-input"
          :disabled="locked"
          min="0"
          max="127"
          step="1"
          :aria-label="midiNumberLabel"
          @input="onInput($event)"
          @blur="onBlur()"
        />
      </div>
    </div>
    <div v-if="inputError" class="input-error">{{ inputError }}</div>
    <div v-if="isCCConflict && messageType === 'cc'" class="cc-warning">
      CC already used by another component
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

const isDropdown = computed(() => props.selectedComponent?.type === "dropdown");

const messageType = computed(() => {
  if (!isDropdown.value) return "cc";
  const mt = (props.selectedComponent?.config as any)?.messageType;
  return mt === "pc" ? "pc" : "cc";
});

const midiNumberLabel = computed(() => {
  if (messageType.value === "pc") return "Program Number";
  return "Midi CC";
});

const midiNumberPrefix = computed(() => {
  if (messageType.value === "pc") return "PC-";
  return "CC-";
});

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
  if (messageType.value === "pc") return "";
  if (rawInput.value === "") return "Value required";
  const v = Number.parseInt(rawInput.value, 10);
  if (Number.isNaN(v)) return "Must be a number";
  if (v < 0 || v > 127) return "Must be between 0 and 127";
  return "";
});

const isCCConflict = computed(() => {
  if (messageType.value === "pc") return false;
  const cc = ccNumber.value;
  if (!props.selectedComponent) return false;
  const cnt = props.usedCcsCounts
    ? (props.usedCcsCounts as Record<string, number>)[String(cc)] ?? 0
    : 0;
  return cnt > 1;
});

function onMessageTypeChange(type: "cc" | "pc") {
  props.updateProperty("messageType", type);
}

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
.config-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  flex-wrap: nowrap;
}
.config-row__label {
  width: 100px;
  flex: 0 0 100px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.message-type-options {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.message-type-option {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  white-space: nowrap;
  font-size: 13px;
}
.message-type-option span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.midi-cc-input {
  width: 88px;
}

.input-error {
  color: var(--color-danger-text);
  font-size: 12px;
  font-weight: 500;
  margin-top: 4px;
}

.cc-warning {
  color: var(--color-warning);
  font-size: 12px;
  font-weight: 500;
  margin-top: 4px;
  margin-bottom: 4px;
}

.cc-prefix {
  font-size: 12px;
  font-weight: 600;
  margin-right: 6px;
}
</style>
