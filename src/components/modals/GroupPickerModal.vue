<template>
  <ModalDialog aria-label="Group picker" @close="onClose">
    <template #header>
      <h3>Group Items</h3>
    </template>

    <div class="group-picker">
      <p class="group-picker__intro">
        Choose an existing group or create a new one:
      </p>
      <ul class="group-list">
        <li v-for="g in groups" :key="g.name" class="group-item">
          <span class="group-item__name"
            >{{ g.name }}
            <small class="group-item__count">({{ g.count }})</small></span
          >
          <div class="group-item__actions">
            <button class="btn btn--primary" @click="selectGroup(g.name)">
              Assign
            </button>
          </div>
        </li>
      </ul>

      <div class="group-create">
        <input
          v-model="newName"
          class="group-input"
          placeholder="New group name"
        />
        <button class="btn btn--primary" @click="createAndSelect">
          Create
        </button>
      </div>
    </div>

    <template #footer>
      <button class="btn" @click="onClose">Close</button>
    </template>
  </ModalDialog>
</template>

<script setup lang="ts">
import ModalDialog from "@/components/modals/ModalDialog.vue";
type Group = { name: string; count: number };
const props = defineProps<{ groups?: Group[] }>();
const emit = defineEmits<{
  (e: "close"): void;
  (e: "select", name: string): void;
  (e: "create", name: string): void;
}>();
import { ref } from "vue";
const newName = ref("");
function selectGroup(name: string) {
  emit("select", name);
  emit("close");
}
function createAndSelect() {
  if (!newName.value || !newName.value.trim()) return;
  emit("create", newName.value.trim());
  emit("close");
  newName.value = "";
}
function onClose() {
  emit("close");
}
</script>
