<template>
  <div class="config-label">
    <div class="config-row">
      <label class="config-row__label" for="labelText">Texte:</label>
      <input
        id="labelText"
        :value="text"
        type="text"
        class="config-row__input"
        :disabled="locked"
        @input="$emit('update:text', ($event.target as HTMLInputElement).value)"
      />
    </div>

    <div class="config-row">
      <label class="config-row__label" for="textColor">Couleur du texte:</label>
      <input
        id="textColor"
        :value="textColor"
        type="color"
        class="config-row__color"
        :disabled="locked"
        @input="
          $emit('update:textColor', ($event.target as HTMLInputElement).value)
        "
      />
    </div>

    <div class="config-row">
      <label class="config-row__label" for="labelBg">Couleur de fond:</label>
      <input
        id="labelBg"
        :value="bg"
        type="color"
        class="config-row__color"
        :disabled="locked"
        @input="$emit('update:bg', ($event.target as HTMLInputElement).value)"
      />
    </div>

    <div class="config-row">
      <label class="config-row__label" for="fontSize">Taille du texte:</label>
      <input
        id="fontSize"
        :value="fontSize"
        type="number"
        min="8"
        max="48"
        class="config-row__input config-row__input--small"
        :disabled="locked"
        @input="
          $emit(
            'update:fontSize',
            parseInt(($event.target as HTMLInputElement).value)
          )
        "
      />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  text?: string;
  textColor?: string;
  bg?: string;
  fontSize?: number;
  locked?: boolean;
}>();

defineEmits<{
  (e: "update:text", value: string): void;
  (e: "update:textColor", value: string): void;
  (e: "update:bg", value: string): void;
  (e: "update:fontSize", value: number): void;
}>();
</script>

<style scoped>
.config-label {
  margin-bottom: 16px;
}

.config-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.config-row__label {
  width: 130px;
  font-size: 14px;
}

.config-row__input {
  flex: 1;
  padding: 6px 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
}

.config-row__input--small {
  width: 80px;
  flex: none;
}

.config-row__color {
  width: 60px;
  height: 36px;
  border: 1px solid #ccc;
  border-radius: 4px;
  cursor: pointer;
}

.config-row__input:disabled,
.config-row__color:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
