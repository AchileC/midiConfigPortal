<template>
  <div class="midi-section">
    <h5>Configuration MIDI</h5>
    <div class="config-row">
      <label class="config-row__label">Contrôleur MIDI:</label>
      <select
        :value="ccNumber"
        class="config-row__input"
        :disabled="locked"
        @change="onChange($event)"
      >
        <option
          v-for="controller in controllers"
          :key="controller.cc"
          :value="controller.cc"
        >
          CC{{ controller.cc }} - {{ controller.name }}
        </option>
      </select>
      <output
        v-if="isCCConflict"
        class="cc-warning"
        aria-live="polite"
        style="color: #b44; margin-top: 6px"
        >⚠ CC déjà utilisé par un autre composant</output
      >
    </div>

    <div class="config-row">
      <label class="config-row__label" for="componentNameInput">Nom:</label>
      <input
        id="componentNameInput"
        :value="componentName"
        type="text"
        class="config-row__input"
        placeholder="Nom du composant"
        @change="onNameChange($event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
type Controller = { cc: number; name: string };
const props = defineProps<{
  selectedComponent?: any;
  controllers?: Controller[];
  usedCcsCounts?: Record<number, number> | { [k: string]: number };
  updateProperty: (k: string, v: any) => void;
}>();
const emit = defineEmits(["update"]);

const ccNumber = computed(() => props.selectedComponent?.config?.ccNumber || 1);
const componentName = computed(
  () => props.selectedComponent?.config?.name || ""
);
const locked = computed(() => props.selectedComponent?.config?.locked || false);

const isCCConflict = computed(() => {
  const cc = ccNumber.value;
  if (!props.selectedComponent) return false;
  const cnt = props.usedCcsCounts ? (props.usedCcsCounts as any)[cc] : 0;
  return cnt > 1;
});

function onChange(e: Event) {
  const v = parseInt((e.target as HTMLSelectElement).value, 10) || 0;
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
</style>
