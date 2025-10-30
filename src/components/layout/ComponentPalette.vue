<template>
  <div class="component-palette">
    <h2>Composants MIDI</h2>

    <div ref="itemsContainer" class="items-container">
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
import { ref, onMounted, onBeforeUnmount, nextTick } from "vue";

const emit = defineEmits(["dragStart", "keyboard-place"]);

const allItems = ref([
  { type: "slider", name: "Slider" },
  { type: "rotary", name: "Rotary" },
  { type: "dropdown", name: "Drop Down List" },
  { type: "button", name: "Button" },
  { type: "toggle_button", name: "Toggle Button" },
]);

const itemsContainer = ref<HTMLElement | null>(null);
let resizeHandler = () => {};

const handleDragStart = (event: DragEvent, type: string) => {
  emit("dragStart", type);
  if (event && event.dataTransfer)
    (event.dataTransfer as DataTransfer).setData("text/plain", type);
};

/**
 * Measure the widest .draggable-item and apply that width to all items.
 * This ensures the icon+name block has a consistent width based on the widest item.
 */
const equalizeItemWidths = async () => {
  await nextTick();
  const container = itemsContainer.value;
  if (!container) return;
  const rawItems = container.querySelectorAll(".draggable-item");
  const items = Array.from(rawItems) as HTMLElement[];
  if (!items.length) return;

  for (const el of items) {
    el.style.width = "";
    el.style.boxSizing = "border-box";
  }

  const widths: number[] = [];
  for (const el of items)
    widths.push(Math.ceil(el.getBoundingClientRect().width));
  const max = Math.max(...widths);

  for (const el of items) {
    el.style.width = `${max}px`;
  }
};

onMounted(() => {
  equalizeItemWidths();

  resizeHandler = () => {
    requestAnimationFrame(() => equalizeItemWidths());
  };
  window.addEventListener("resize", resizeHandler);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", resizeHandler);
});
</script>
