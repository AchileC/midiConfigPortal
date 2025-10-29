<template>
  <div class="grid-toolbar">
    <slot />
  </div>
</template>

<script setup lang="ts"></script>

<style scoped>
.grid-toolbar {
  display: flex;
  gap: 8px;
  padding: 8px;
}
</style>
