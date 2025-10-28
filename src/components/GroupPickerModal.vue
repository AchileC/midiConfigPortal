<template>
  <ModalDialog aria-label="Sélecteur de groupe" @close="onClose">
    <template #header>
      <h3>Grouper les éléments</h3>
    </template>

    <div>
      <p>Choisissez un groupe existant ou créez-en un nouveau :</p>
      <ul style="max-height:200px; overflow:auto; padding-left:16px;">
        <li v-for="g in groups" :key="g.name" style="margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
          <span>{{ g.name }} <small style="color:#666;">({{ g.count }})</small></span>
          <button class="btn" @click="selectGroup(g.name)">Affecter</button>
        </li>
      </ul>

      <div style="margin-top:12px; display:flex; gap:8px; align-items:center;">
        <input v-model="newName" placeholder="Nouveau nom de groupe" />
        <button class="btn btn--primary" @click="createAndSelect">Créer</button>
      </div>
    </div>

    <template #footer>
      <button class="btn" @click="onClose">Fermer</button>
    </template>
  </ModalDialog>
</template>

<script setup>
import ModalDialog from './ModalDialog.vue';
const props = defineProps({ groups: { type: Array, default: () => [] } });
const emit = defineEmits(['close','select','create']);
import { ref } from 'vue';
const newName = ref('');
function selectGroup(name) { emit('select', name); emit('close'); }
function createAndSelect() { if (!newName.value || !newName.value.trim()) return; emit('create', newName.value.trim()); emit('close'); newName.value = ''; }
function onClose() { emit('close'); }
</script>

<style scoped>
input { padding:6px 8px; border:1px solid #ddd; border-radius:4px; }
</style>
