<template>
  <div class="selection-action-bar" aria-label="Actions sélection multiples">
    <span class="selection-count">Sélection: {{ count }}</span>
    <button class="btn" @click="$emit('group')">Grouper</button>
    <button class="btn btn--primary" @click="$emit('toggle-lock')">
      {{ locked ? "Déverrouiller" : "Verrouiller" }}
    </button>
    <button class="btn btn--danger" @click="$emit('delete')">Supprimer</button>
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
