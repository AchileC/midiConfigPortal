<template>
  <div class="config-header">
    <h3>Configuration</h3>
    <div class="config-title">
      <div class="name-left">
        <button
          v-if="!isEditing"
          type="button"
          class="name-display"
          title="Click to rename component"
          @click="startEditing"
        >
          <span class="name-display__text">{{
            componentName || selectedComponent?.type
          }}</span>
          <svg-icon
            type="mdi"
            :path="mdiPencilOutline"
            :size="14"
            class="name-display__icon"
            aria-hidden="true"
          />
        </button>
        <input
          v-else
          ref="nameInputRef"
          v-model="localName"
          class="name-input"
          aria-label="Edit component name"
          @keydown.enter.prevent="save"
          @keydown.esc.prevent="cancel"
          @blur="save"
        />
      </div>

      <div class="name-right">
        <button
          class="btn btn--lock"
          :aria-pressed="locked ? 'true' : 'false'"
          @click="toggleLock"
        >
          <span class="btn-icon-label">
            <svg-icon
              type="mdi"
              :path="locked ? mdiLockOpenVariant : mdiLock"
              :size="14"
            />
            <span>{{ locked ? "Unlock" : "Lock" }}</span>
          </span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from "vue";
import { mdiLock, mdiLockOpenVariant, mdiPencilOutline } from "@mdi/js";

import type { PlacedItem } from "@/types/config";

const props = defineProps<{
  selectedComponent?: PlacedItem | null;
  componentName?: string | null;
  updateProperty?: ((key: string, value: unknown) => void) | null;
  locked?: boolean | null;
}>();
const emit = defineEmits(["duplicate", "delete", "close"]);

const isEditing = ref(false);
const localName = ref(props.componentName || "");
const nameInputRef = ref<HTMLInputElement | null>(null);

watch(
  () => props.componentName,
  (v) => {
    if (!isEditing.value) {
      localName.value = v || "";
    }
  }
);

const startEditing = async () => {
  isEditing.value = true;
  await nextTick();
  nameInputRef.value?.focus();
  nameInputRef.value?.select();
};

const save = () => {
  if (props.updateProperty) {
    props.updateProperty("name", localName.value);
  }
  isEditing.value = false;
};

const cancel = () => {
  localName.value = props.componentName || "";
  isEditing.value = false;
};

const toggleLock = () => {
  if (!props.updateProperty) return;
  const newVal = !props.locked;
  props.updateProperty("locked", newVal);
};
</script>

<style scoped>
.config-header {
  margin-bottom: 12px;
}
.config-header h3 {
  margin: 0 0 8px 0;
  font-size: 13px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-secondary);
}
.config-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.name-left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}
.name-display {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--border-radius-md);
  padding: 4px 6px;
  margin: 0;
  color: var(--text-primary);
  font-size: 15px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  max-width: 100%;
  transition: var(--transition-fast);
}
.name-display:hover {
  background: var(--bg-recessed);
  border-color: var(--border-medium);
}
.name-display__text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.name-display__icon {
  color: var(--text-secondary);
  flex-shrink: 0;
}
.name-input {
  font-size: 14px;
  padding: 5px 8px;
  border-radius: var(--border-radius-md);
  border: 1px solid var(--color-primary);
  background: var(--bg-recessed);
  color: var(--text-primary);
  width: 100%;
}
.name-right {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}
.btn--lock {
  padding: 6px 10px;
}
.btn-icon-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
