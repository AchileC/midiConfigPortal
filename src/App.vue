<template>
  <div class="app-container">
    <!-- Header avec configuration MIDI -->
    <HeaderBar
      :can-undo="canUndo()"
      :can-redo="canRedo()"
      :current-mode="currentMode"
      @undo="undo"
      @redo="redo"
      @toggle-mode="toggleMode"
      @export="exportToJSON"
      @import-file="handleImportFile"
    />

    <!-- Corps principal -->
    <div class="main-container">
      <!-- Canvas de grille -->
      <div class="canvas-section">
        <GridCanvas 
          :placed-items="placedItems"
          :selected-component="selectedComponent"
          :selected-items="selectedIds"
          :current-mode="currentMode"
          @component-click="handleComponentClick"
          @drop="handleDrop"
          @update="handleUpdate"
          @selection-set="handleSelectionSet"
          @selection-toggle="handleSelectionToggle"
          @selection-clear="handleSelectionClear"
        />
        <!-- Small action bar for multi-selection (only in edit mode) -->
        <SelectionActionBar
          v-if="currentMode === 'edit' && selectedIds.length > 1"
          :count="selectedIds.length"
          :locked="isSelectionLocked()"
          @group="onGroupAction"
          @toggle-lock="onToggleLockAction"
          @delete="onDeleteAction"
        />
      </div>

      <Sidebar
        :active-tab="activeTab"
        :current-mode="currentMode"
        :selected-component="selectedComponent"
        :used-ccs-counts="usedCCsCounts"
  :groups="groupsList()"
        :show-delete-group-modal="showDeleteGroupModal"
        :modal-group-name="modalGroupName"
        :is-group-open="isGroupOpen"
        :toggle-group-panel="toggleGroupPanel"
        :is-group-locked="isGroupLocked"
        @update:active-tab="(t) => { activeTab = t }"
        @drag-start="handleDragStart"
        @keyboard-place="handleKeyboardPlace"
        @select-group-members="selectGroupMembers"
        @toggle-lock-group="toggleLockGroup"
        @duplicate-group="duplicateGroup"
        @prompt-delete-group="promptDeleteGroup"
        @cancel-delete-group="cancelDeleteGroup"
  @confirm-delete-group="handleConfirmDeleteGroup"
        @update="handleUpdate"
        @duplicate="handleDuplicate"
        @delete="handleDelete"
        @close="handleClose"
        @open-group-picker="openGroupPickerForSelected"
      />
    </div>

    <!-- Global modals: moved here so they can open regardless of which sidebar tab is active -->
    <GroupPickerModal
      v-if="showGroupPicker"
      :groups="groupsList()"
      @select="groupPickerSelected"
      @create="groupPickerSelected"
      @close="handleGroupPickerClose"
    />

    <ConfirmModal
      v-if="showDeleteSelectedModal"
      title="Supprimer les éléments sélectionnés"
      :message="`Supprimer ${selectedIds.length} éléments sélectionnés ?`"
      confirm-label="Supprimer"
      @confirm="deleteSelectedConfirmed"
      @cancel="() => { showDeleteSelectedModal = false }"
      @close="() => { showDeleteSelectedModal = false }"
    />

  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted, onUnmounted } from 'vue';
import GridCanvas from './components/GridCanvas.vue';
import ComponentPalette from './components/ComponentPalette.vue';
import ComponentConfig from './components/ComponentConfig.vue';
import GroupPickerModal from './components/GroupPickerModal.vue';
import ConfirmModal from './components/ConfirmModal.vue';
import ModalDialog from './components/ModalDialog.vue';
import HeaderBar from './components/HeaderBar.vue';
import SelectionActionBar from './components/SelectionActionBar.vue';
import Sidebar from './components/SidebarMenu.vue';
import { useMidi } from './composables/useMidi.js';
import { usePlacement } from './composables/usePlacement.js';
import { usePersistence } from './composables/usePersistence.js';

const { initializeMidi } = useMidi();

// État de l'application
const selectedComponent = ref(null);
const selectedIds = ref([]);
const currentMode = ref('edit'); // 'edit' ou 'run'
const activeTab = ref('components');

// placement & history (moved to composable)
const {
  placedItems,
  nextId,
  saveToHistory,
  undo,
  redo,
  canUndo,
  canRedo,
  usedCCsCounts,
  computeUsedCCs,
  saveAutosave,
  hasSavedSession,
  // helpers
  createComponent,
  getNextAvailableCC,
  getDefaultConfig,
  groupsList,
  getGroupMemberIds,
  toggleLockGroup,
  isGroupLocked,
  duplicateGroup,
  confirmDeleteGroup
} = usePlacement();

const { validateConfig, exportToJSON, importFromFile, restoreFromAutosave } = usePersistence(placedItems, nextId, computeUsedCCs, saveToHistory);

// State modal suppression
const showDeleteGroupModal = ref(false);
const modalGroupName = ref('');
const showGroupPicker = ref(false);
const groupPickerTargetId = ref(null);
const showDeleteSelectedModal = ref(false);

// Historique pour UNDO/REDO
const history = ref([]);
const historyIndex = ref(-1);
const maxHistorySize = 50;

// Initialiser MIDI au démarrage
initializeMidi();

// Raccourcis clavier
const handleKeydown = (event) => {
  if (event.ctrlKey || event.metaKey) {
    switch (event.key.toLowerCase()) {
      case 'z':
        event.preventDefault();
        if (event.shiftKey) {
          redo();
        } else {
          undo();
        }
        break;
      case 'y':
        event.preventDefault();
        redo();
        break;
    }
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
  // Global error handlers to surface runtime errors (helps debugging crashes on button clicks)
  window.addEventListener('error', (ev) => {
    try {
      console.error('Global error captured:', ev.error || ev.message, ev.error && ev.error.stack);
      // show a non-blocking user-visible alert so the user knows something failed
      // (avoid spamming; only show basic info)
      alert('Erreur détectée: ' + (ev.message || (ev.error && ev.error.message) || 'voir console'));
    } catch (e) {}
  });
  window.addEventListener('unhandledrejection', (ev) => {
    try {
      console.error('Unhandled promise rejection:', ev.reason);
      alert('Promise rejetée sans prise en charge: voir console');
    } catch (e) {}
  });
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
});

// placedItems/history and autosave handled by `usePlacement` composable

// Persistence (export/import/restore) handled by usePersistence; wrapper below adapts the file-input event
const handleImportFile = async (event) => {
  const file = event?.target?.files ? event.target.files[0] : null;
  if (!file) return;
  const res = await importFromFile(file);
  if (!res.ok) {
    if (res.errors) alert('Fichier invalide:\n' + res.errors.join('\n'));
    else alert('Erreur lors de l\'import: ' + (res.reason || JSON.stringify(res.error)));
  } else {
    selectedComponent.value = null;
    console.log('Import réussi');
  }
  // reset input (if used)
  try { if (event.target) event.target.value = ''; } catch (e) {}
};

const handleRestoreAutosave = () => {
  const res = restoreFromAutosave();
  if (!res.ok) {
    if (res.reason === 'no-autosave') return alert('Aucune session sauvegardée trouvée.');
    if (res.errors) return alert('Session corrompue:\n' + res.errors.join('\n'));
    return alert('Impossible de restaurer la session.');
  }
  alert('Session restaurée');
};

// Les calculs liés aux CC et l'autosave sont gérés par `usePlacement`.
watch(placedItems, () => {
  computeUsedCCs();
  saveAutosave();
  hasSavedSession.value = !!localStorage.getItem('midi-config-portal:autosave');
}, { deep: true });

// Gestion du drag & drop
const handleDragStart = (type) => {
  console.log('Drag started:', type);
};

// Placement via clavier depuis la palette (position par défaut)
const handleKeyboardPlace = (type) => {
  const x = 50;
  const y = 50;
  const newItem = createComponent(type, x, y);
  placedItems.value.push(newItem);
  saveToHistory();
  console.log('Item placed by keyboard:', newItem);
};

// Group management utilities (thin wrappers using composable helpers)
const selectGroupMembers = (groupName) => {
  selectedIds.value = getGroupMemberIds(groupName);
  if (selectedIds.value.length === 1) {
    const id = selectedIds.value[0];
    selectedComponent.value = placedItems.value.find(it => it.config.id === id) || null;
    activeTab.value = 'config';
  } else {
    selectedComponent.value = null;
  }
};

// state for opened/closed group panels in the sidebar
const openGroups = reactive({});

const toggleGroupPanel = (groupName) => {
  openGroups[groupName] = !openGroups[groupName];
};

const isGroupOpen = (groupName) => !!openGroups[groupName];

// Instead of immediate deletion, prompt the modal with choices
const promptDeleteGroup = (groupName) => {
  modalGroupName.value = groupName;
  showDeleteGroupModal.value = true;
};

const cancelDeleteGroup = () => {
  showDeleteGroupModal.value = false;
  modalGroupName.value = '';
};

const handleConfirmDeleteGroup = async (deleteItems) => {
  const groupName = modalGroupName.value;
  await confirmDeleteGroup(groupName, deleteItems);
  showDeleteGroupModal.value = false;
  modalGroupName.value = '';
};



const handleDrop = ({ type, x, y }) => {
  const newItem = createComponent(type, x, y);
  placedItems.value.push(newItem);
  saveToHistory(); // Sauvegarder après ajout
  console.log('Item dropped:', newItem);
};

// createComponent/getDefaultConfig/getNextAvailableCC are provided by usePlacement composable

// Gestion de la sélection
const handleComponentClick = (component) => {
  selectedComponent.value = component;
  // si on est en mode édition, afficher immédiatement l'onglet de configuration
  if (currentMode.value === 'edit') activeTab.value = 'config';
};

// Selection handlers emitted by GridCanvas (lasso, shift-select)
const handleSelectionSet = (ids) => {
  selectedIds.value = Array.isArray(ids) ? ids : [];
  if (selectedIds.value.length === 1) {
    const id = selectedIds.value[0];
    selectedComponent.value = placedItems.value.find(it => it.config.id === id) || null;
  } else {
    selectedComponent.value = null;
  }
};

const handleSelectionToggle = (id) => {
  const idx = selectedIds.value.indexOf(id);
  if (idx === -1) selectedIds.value.push(id);
  else selectedIds.value.splice(idx, 1);
  if (selectedIds.value.length === 1) {
    const only = selectedIds.value[0];
    selectedComponent.value = placedItems.value.find(it => it.config.id === only) || null;
  } else {
    selectedComponent.value = null;
  }
};

const handleSelectionClear = () => {
  selectedIds.value = [];
  selectedComponent.value = null;
};

// Keep activeTab in sync: if config tab is active but nothing selected, go back to components
watch(selectedComponent, (val) => {
  if (!val && activeTab.value === 'config') activeTab.value = 'components';
});

// If there are no groups but the Groups tab was active, switch back
watch(placedItems, () => {
  if (groupsList().length === 0 && activeTab.value === 'groups') activeTab.value = 'components';
}, { deep: true });

// Actions for multi-selection
const groupSelected = () => {
  // Opened via modal now
  showGroupPicker.value = true;
};

const toggleLockSelected = () => {
  // If any selected item is locked, unlock them all; otherwise lock them all
  const anyLocked = selectedIds.value.some(id => {
    const it = placedItems.value.find(p => p.config.id === id);
    return it && it.config.locked;
  });
  const newLocked = !anyLocked;
  for (const id of selectedIds.value) {
    const it = placedItems.value.find(p => p.config.id === id);
    if (it) it.config.locked = newLocked;
  }
  saveToHistory();
};

// Return true if at least one selected item is locked
const isSelectionLocked = () => {
  return selectedIds.value.some(id => {
    const it = placedItems.value.find(p => p.config.id === id);
    return it && it.config.locked;
  });
};

const deleteSelected = () => {
  // Trigger confirm modal
  showDeleteSelectedModal.value = true;
};

// Wrapper handlers to add logging and guard against runtime errors that could freeze the UI
const onGroupAction = () => {
  try {
    console.log('onGroupAction clicked, selectedIds=', selectedIds.value);
    showGroupPicker.value = true;
    console.log('showGroupPicker set true (next tick)');
  } catch (e) {
    console.error('Error in onGroupAction', e);
    alert('Erreur lors de l\'ouverture du sélecteur de groupe: ' + (e && e.message));
  }
};

const onToggleLockAction = () => {
  try {
    console.log('onToggleLockAction clicked, selectedIds=', selectedIds.value);
    toggleLockSelected();
  } catch (e) {
    console.error('Error in onToggleLockAction', e);
    alert('Erreur lors du verrouillage/déverrouillage: ' + (e && e.message));
  }
};

const onDeleteAction = () => {
  try {
    console.log('onDeleteAction clicked, selectedIds=', selectedIds.value);
    showDeleteSelectedModal.value = true;
  } catch (e) {
    console.error('Error in onDeleteAction', e);
    alert('Erreur lors de la suppression: ' + (e && e.message));
  }
};

// Called when the GroupPickerModal selects/creates a group name
const assignGroupToSelected = (name) => {
  if (!name) return;
  for (const id of selectedIds.value) {
    const it = placedItems.value.find(p => p.config.id === id);
    if (it) it.config.group = name;
  }
  showGroupPicker.value = false;
  saveToHistory();
};

// Open group picker for the currently selected single component
const openGroupPickerForSelected = () => {
  if (!selectedComponent.value) return;
  groupPickerTargetId.value = selectedComponent.value.config.id;
  showGroupPicker.value = true;
};

// Unified handler when a group is selected/created from the modal
const groupPickerSelected = (name) => {
  console.log('groupPickerSelected called with', name, 'targetId=', groupPickerTargetId.value, 'selectedIds=', selectedIds.value);
  if (!name) return;
  if (groupPickerTargetId.value) {
    const it = placedItems.value.find(p => p.config.id === groupPickerTargetId.value);
    if (it) it.config.group = name;
    groupPickerTargetId.value = null;
  } else {
    // apply to multi-selection
    assignGroupToSelected(name);
  }
  showGroupPicker.value = false;
  console.log('groupPickerSelected finished, showGroupPicker=', showGroupPicker.value);
  saveToHistory();
};

const handleGroupPickerClose = () => {
  console.log('handleGroupPickerClose called; hiding group picker. targetId before reset=', groupPickerTargetId.value);
  showGroupPicker.value = false;
  groupPickerTargetId.value = null;
};

const deleteSelectedConfirmed = () => {
  for (let i = placedItems.value.length - 1; i >= 0; i--) {
    if (selectedIds.value.includes(placedItems.value[i].config.id)) placedItems.value.splice(i, 1);
  }
  selectedIds.value = [];
  selectedComponent.value = null;
  showDeleteSelectedModal.value = false;
  computeUsedCCs();
  saveToHistory();
};

// Gestion de la configuration
const handleUpdate = (updatedComponent) => {
  if (updatedComponent) {
    // Si un composant modifié est fourni, le mettre à jour dans la liste
    const index = placedItems.value.findIndex(item => item.config.id === updatedComponent.config.id);
    if (index !== -1) {
      placedItems.value[index] = updatedComponent;
      selectedComponent.value = updatedComponent;
    }
  }
  console.log('Component updated:', selectedComponent.value);
  saveToHistory(); // Sauvegarder après mise à jour
};

const handleDuplicate = () => {
  if (selectedComponent.value) {
    const duplicate = createComponent(
      selectedComponent.value.type,
      selectedComponent.value.x + 30,
      selectedComponent.value.y + 30
    );
    
    // Copier la configuration
    Object.assign(duplicate.config, selectedComponent.value.config);
  duplicate.config.id = nextId.value++;
    duplicate.config.label = `${duplicate.config.label}_copy`;
    
    placedItems.value.push(duplicate);
    selectedComponent.value = duplicate;
    saveToHistory(); // Sauvegarder après duplication
  }
};

const handleDelete = () => {
  if (selectedComponent.value) {
    const index = placedItems.value.findIndex(
      item => item.config.id === selectedComponent.value.config.id
    );
    if (index !== -1) {
      placedItems.value.splice(index, 1);
      selectedComponent.value = null;
      saveToHistory(); // Sauvegarder après suppression
    }
  }
};

const handleClose = () => {
  selectedComponent.value = null;
};

// Gestion du mode Edit/Run
const toggleMode = () => {
  currentMode.value = currentMode.value === 'edit' ? 'run' : 'edit';
  // Désélectionner le composant lors du changement de mode
  if (currentMode.value === 'run') {
    selectedComponent.value = null;
  }
  console.log('Mode changed to:', currentMode.value);
};
</script>