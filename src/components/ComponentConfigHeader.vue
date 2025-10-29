<template>
  <div class="config-header">
    <h3>Configuration</h3>
    <div class="config-title">
      <h4>{{ selectedComponent?.config?.name || selectedComponent?.type }}</h4>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ selectedComponent?: any | null }>();
const emit = defineEmits(["duplicate", "delete", "close"]);
</script>

<style scoped>
.config-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.btn {
  padding: 6px 10px;
  border-radius: 6px;
}
.btn--delete {
  background: #f8d7da;
}
</style>
