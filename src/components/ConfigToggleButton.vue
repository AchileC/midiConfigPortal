<template>
  <div class="config-type-toggle">
    <div class="config-row">
      <label class="config-row__label">Default:</label>
      <input
        :value="defaultVal"
        type="number"
        class="config-row__input"
        min="0"
        max="127"
        :disabled="locked"
        @change="
          onChange('defaultVal', ($event.target as HTMLInputElement).value)
        "
      />
    </div>

    <div class="config-row">
      <label class="config-row__label">Valeur On:</label>
      <input
        :value="valueOn"
        type="number"
        class="config-row__input"
        min="0"
        max="127"
        :disabled="locked"
        @change="onChange('valueOn', ($event.target as HTMLInputElement).value)"
      />
    </div>

    <div class="config-row">
      <label class="config-row__label">Valeur Off:</label>
      <input
        :value="valueOff"
        type="number"
        class="config-row__input"
        min="0"
        max="127"
        :disabled="locked"
        @change="
          onChange('valueOff', ($event.target as HTMLInputElement).value)
        "
      />
    </div>

    <div class="config-row">
      <label class="config-row__label">Couleur (bg):</label>
      <input
        :value="bg"
        type="color"
        class="config-row__input config-row__input--color"
        @change="onChange('bg', ($event.target as HTMLInputElement).value)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps({
  defaultVal: { type: Number, default: 0 },
  valueOn: { type: Number, default: 127 },
  valueOff: { type: Number, default: 0 },
  bg: { type: String, default: "#007bff" },
  locked: { type: Boolean, default: false },
});

const emit = defineEmits([
  "update:defaultVal",
  "update:valueOn",
  "update:valueOff",
  "update:bg",
]);

const onChange = (field: string, val: any) => {
  if (field === "bg") {
    emit(`update:${field}`, String(val));
    emit(`update:${field}`, String(val));
    return;
  }
  const parsed = parseInt(String(val), 10) || 0;
  emit(`update:${field}` as any, parsed);
  const kebab = field.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  emit(`update:${kebab}` as any, parsed);
};
</script>
