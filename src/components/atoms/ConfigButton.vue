<template>
  <div class="config-type-button">
    <div class="config-row">
      <label class="config-row__label" for="btnBgInput">Background:</label>
      <input
        id="btnBgInput"
        :value="bg"
        type="color"
        class="config-row__input config-row__input--color"
        :disabled="locked"
        @change="onChange('bg', ($event.target as HTMLInputElement).value)"
      />
    </div>

    <div class="config-row">
      <label class="config-row__label" for="btnPressedInput"
        >Pressed value:</label
      >
      <input
        id="btnPressedInput"
        :value="pressed"
        type="number"
        class="config-row__input"
        min="0"
        max="127"
        :disabled="locked"
        @change="onChange('pressed', ($event.target as HTMLInputElement).value)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps({
  bg: { type: String, default: "#38bdf8" },
  pressed: { type: Number, default: 127 },
  locked: { type: Boolean, default: false },
});

const emit = defineEmits(["update:bg", "update:pressed"]);

const onChange = (field: string, val: string | number) => {
  if (field === "bg") {
    emit("update:bg", val);
    return;
  }
  const parsed = parseInt(String(val), 10) || 0;
  emit("update:pressed", parsed);
};
</script>
