<template>
  <div class="config-type-button">
    <div class="config-row">
      <label class="config-row__label">Couleur (bg):</label>
      <input
        :value="bg"
        type="color"
        class="config-row__input config-row__input--color"
        @change="onChange('bg', ($event.target as HTMLInputElement).value)"
      />
    </div>

    <div class="config-row">
      <label class="config-row__label">Pressed value:</label>
      <input
        :value="pressed"
        type="number"
        class="config-row__input"
        min="0"
        max="127"
        @change="onChange('pressed', ($event.target as HTMLInputElement).value)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps({
  bg: { type: String, default: "#007bff" },
  pressed: { type: Number, default: 127 },
});

const emit = defineEmits(["update:bg", "update:pressed"]);

const onChange = (field: string, val: string | number) => {
  if (field === "bg") {
    emit("update:bg", val);
    emit("update:bg", val);
    return;
  }
  const parsed = parseInt(String(val), 10) || 0;
  emit("update:pressed", parsed);
  emit("update:pressed", parsed);
};
</script>
