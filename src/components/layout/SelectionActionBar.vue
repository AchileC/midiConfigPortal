<template>
  <div class="selection-action-bar" aria-label="Multiple selection actions">
    <span class="selection-count">{{ count }} selected</span>
    <button type="button" class="btn btn--surface" @click="$emit('group')">
      Group
    </button>
    <button
      type="button"
      class="btn btn--surface"
      @click="$emit('toggle-lock')"
    >
      {{ locked ? "Unlock" : "Lock" }}
    </button>
    <button type="button" class="btn btn--danger" @click="$emit('delete')">
      Delete
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps({
  count: { type: Number, default: 0 },
  locked: { type: Boolean, default: false },
});
defineEmits(["group", "toggle-lock", "delete"]);
</script>
