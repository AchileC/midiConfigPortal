<template>
  <div class="selection-action-bar" aria-label="Multiple selection actions">
    <span class="selection-count">Selection: {{ count }}</span>
    <button class="btn" @click="$emit('group')">Group</button>
    <button class="btn btn--primary" @click="$emit('toggle-lock')">
      {{ locked ? "Unlock" : "Lock" }}
    </button>
    <button class="btn btn--danger" @click="$emit('delete')">Delete</button>
  </div>
</template>

<script setup lang="ts">
const props = defineProps({
  count: { type: Number, default: 0 },
  locked: { type: Boolean, default: false },
});
const emit = defineEmits(["group", "toggle-lock", "delete"]);
</script>

<style scoped>
.selection-action-bar {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px;
  background: var(--bg-panel);
  border-radius: 6px;
}
.selection-count {
  font-weight: 600;
}
</style>
