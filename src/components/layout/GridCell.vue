<template>
  <div
    class="grid-cell"
    role="button"
    tabindex="0"
    @click.stop="onClick"
    @mousedown.stop="onMouseDown"
  ></div>
</template>

<script setup lang="ts">
import { defineProps, defineEmits } from "vue";
import type { PlacedItem } from "@/types/config";

const props = defineProps<{ item: PlacedItem }>();
const emit = defineEmits(["click", "mousedown"]);

function onClick(e: MouseEvent) {
  emit("click", props.item, e);
}

function onMouseDown(e: MouseEvent) {
  emit("mousedown", props.item, e);
}
</script>

<style scoped>
.grid-cell {
  width: 100%;
  height: 100%;
  background: transparent;
}
</style>
