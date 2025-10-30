<template>
  <div class="config-header">
    <h3>Configuration</h3>
    <div class="config-title">
      <div class="name-left">
        <h4 v-if="!isEditing" class="name-display" @click="startEditing">
          {{ componentName || selectedComponent?.type }}
        </h4>
        <input
          v-else
          ref="nameInputRef"
          v-model="localName"
          class="name-input"
          aria-label="Modifier le nom du composant"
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
          {{ locked ? "🔒 Déverrouiller" : "🔓 Verrouiller" }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from "vue";

const props = defineProps<{
  selectedComponent?: any | null;
  componentName?: string | null;
  updateProperty?: ((key: string, value: any) => void) | null;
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
  const newVal = !Boolean(props.locked);
  props.updateProperty("locked", newVal);
};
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
.name-display {
  cursor: pointer;
  margin: 0;
}
.name-input {
  font-size: 1rem;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid #ccc;
}
.config-header {
  margin-bottom: 12px;
}
.name-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.name-right {
  display: flex;
  align-items: center;
}
.btn--lock {
  padding: 6px 10px;
  border-radius: 6px;
}
</style>
