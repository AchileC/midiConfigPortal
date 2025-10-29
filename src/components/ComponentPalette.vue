<template>
  <div class="component-palette">
    <h2>Composants MIDI</h2>

    <div class="items-container">
      <button
        v-for="item in allItems"
        :key="item.type"
        :data-item-type="item.type"
        draggable="true"
        class="draggable-item"
        type="button"
        :aria-label="`Ajouter ${item.name}`"
        @dragstart="(e) => handleDragStart(e, item.type)"
        @keydown="
          (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              $emit('keyboard-place', item.type);
            }
          }
        "
      >
        <div class="preview-box" aria-hidden="true">
          <template v-if="item.type === 'slider'">
            <div class="slider-preview">
              <svg-icon type="mdi" :path="mdiTuneVariant" />
            </div>
          </template>
          <template v-else-if="item.type === 'rotary'">
            <div class="rotary-preview">
              <svg-icon type="mdi" :path="mdiPotMixOutline" />
            </div>
          </template>
          <template v-else-if="item.type === 'dropdown'">
            <div class="dropdown-preview">
              <svg-icon type="mdi" :path="mdiArrowDownDropCircleOutline" />
            </div>
          </template>
          <template v-else-if="item.type === 'button'">
            <div class="button-preview">
              <svg-icon type="mdi" :path="mdiButtonCursor" />
            </div>
          </template>
          <template v-else-if="item.type === 'toggle_button'">
            <div class="toggle-preview">
              <svg-icon type="mdi" :path="mdiToggleSwitchOutline" />
            </div>
          </template>
          <template v-else>
            <div class="generic-preview">●</div>
          </template>
        </div>
        <span class="item-name">{{ item.name }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  mdiArrowDownDropCircleOutline,
  mdiButtonCursor,
  mdiPotMixOutline,
  mdiToggleSwitchOutline,
  mdiTuneVariant,
} from "@mdi/js";
import { ref } from "vue";

const emit = defineEmits(["dragStart", "keyboard-place"]);

const allItems = ref([
  { type: "slider", name: "Slider" },
  { type: "rotary", name: "Rotary" },
  { type: "dropdown", name: "Drop Down List" },
  { type: "button", name: "Button" },
  { type: "toggle_button", name: "Toggle Button" },
]);

const handleDragStart = (event: DragEvent, type: string) => {
  emit("dragStart", type);
  if (event && event.dataTransfer)
    (event.dataTransfer as DataTransfer).setData("text/plain", type);
};
</script>
