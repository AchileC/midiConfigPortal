<template>
  <div class="config-type-range">
    <div class="config-row">
      <label class="config-row__label">Current Value:</label>
      <input
        :value="currentValue"
        type="range"
        class="config-row__input config-row__input--range"
        :min="min"
        :max="max"
        :disabled="locked"
        @input="onInput(($event.target as HTMLInputElement).value)"
      />
      <span class="config-row__value">{{ currentValue }}</span>
    </div>

    <div class="config-row">
      <label class="config-row__label">Min:</label>
      <input
        :value="min"
        type="number"
        class="config-row__input"
        min="0"
        max="127"
        :disabled="locked"
        @change="onChange('min', ($event.target as HTMLInputElement).value)"
      />
    </div>

    <div class="config-row">
      <label class="config-row__label">Max:</label>
      <input
        :value="max"
        type="number"
        class="config-row__input"
        min="0"
        max="127"
        :disabled="locked"
        @change="onChange('max', ($event.target as HTMLInputElement).value)"
      />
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
      <label class="config-row__label">Background:</label>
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
const props = defineProps<{
  currentValue?: number;
  min?: number;
  max?: number;
  offset?: number;
  bg?: string;
  locked?: boolean;
}>();

const emit = defineEmits<{
  (e: `update:${string}`, v: number | string): void;
  (e: "update:currentValue", v: number): void;
  (e: "update:current-value", v: number): void;
  (e: "update:bg", v: string): void;
  (e: "update:min", v: number): void;
  (e: "update:max", v: number): void;
  (e: "update:offset", v: number): void;
}>();

const onInput = (val: unknown) => {
  const n = parseInt(String(val), 10) || 0;
  emit("update:currentValue", n);
  emit("update:current-value", n);
};

const onChange = (field: string, val: unknown) => {
  if (field === "bg") {
    emit("update:bg", String(val));
    return;
  }
  const n = parseInt(String(val), 10) || 0;
  emit(`update:${field}`, n);
  const kebab = field.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  emit(`update:${kebab}`, n);
};
</script>
