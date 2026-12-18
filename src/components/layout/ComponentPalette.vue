<template>
  <div class="component-palette">
    <h2>MIDI Components</h2>
    <div class="items-container">
      <button
        v-for="item in allItems"
        :key="item.type"
        :data-item-type="item.type"
        draggable="true"
        class="draggable-item"
        type="button"
        :aria-label="`Add ${item.name}`"
        @click="() => handleClick(item.type)"
        @dragstart="(e) => handleDragStart(e, item.type)"
        @dragend="handleDragEnd"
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
          <svg-icon type="mdi" :path="item.icon" :size="18" />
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
  mdiFormatText,
  mdiKnob,
  mdiToggleSwitchOutline,
  mdiTuneVariant,
} from "@mdi/js";

const emit = defineEmits(["dragStart", "keyboard-place", "component-click"]);

const allItems = [
  { type: "slider", name: "Slider", icon: mdiTuneVariant },
  { type: "rotary", name: "Rotary Knob", icon: mdiKnob },
  {
    type: "dropdown",
    name: "Dropdown List",
    icon: mdiArrowDownDropCircleOutline,
  },
  { type: "button", name: "Momentary Button", icon: mdiButtonCursor },
  {
    type: "toggle_button",
    name: "Toggle Switch",
    icon: mdiToggleSwitchOutline,
  },
  { type: "label", name: "Section Label", icon: mdiFormatText },
];

let isDragging = false;

const handleDragStart = (event: DragEvent, type: string) => {
  isDragging = true;
  emit("dragStart", type);
  if (event && event.dataTransfer)
    (event.dataTransfer as DataTransfer).setData("text/plain", type);
};

const handleDragEnd = () => {
  setTimeout(() => {
    isDragging = false;
  }, 50);
};

const handleClick = (type: string) => {
  if (!isDragging) {
    emit("component-click", type);
  }
};
</script>
