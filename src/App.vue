<template>
  <div class="app-container">
    <!-- Header avec configuration MIDI -->
    <div class="header-section">
      <MidiConfig />
      
      <!-- Contrôles d'historique et fichiers -->
      <div class="header-controls">
        <!-- UNDO/REDO -->
        <div class="history-controls">
          <button 
            :disabled="!canUndo()" 
            class="btn btn--history"
            title="Annuler (Ctrl+Z)"
            @click="undo"
          >
            ↶ Annuler
          </button>
          <button 
            :disabled="!canRedo()" 
            class="btn btn--history"
            title="Refaire (Ctrl+Y)"
            @click="redo"
          >
            ↷ Refaire
          </button>
        </div>

        <!-- Mode Switch -->
        <div class="mode-controls">
          <button 
            :class="['btn', 'btn--mode', currentMode === 'edit' ? 'btn--mode-edit' : 'btn--mode-run']" 
            :title="currentMode === 'edit' ? 'Passer en mode Run' : 'Passer en mode Edit'"
            @click="toggleMode"
          >
            <span v-if="currentMode === 'edit'">🔧 Edit</span>
            <span v-else>▶️ Run</span>
          </button>
        </div>

        <!-- Import/Export -->
        <div class="file-controls">
          <button 
            class="btn btn--file btn--export" 
            title="Exporter la configuration"
            @click="exportToJSON"
          >
            📄 Exporter
          </button>
          <input 
            ref="fileInput" 
            type="file" 
            accept=".json"
            style="display: none"
            @change="importFromJSON"
          >
          <button 
            class="btn btn--file btn--import" 
            title="Importer une configuration"
            @click="$refs.fileInput.click()"
          >
            📁 Importer
          </button>
        </div>
      </div>
    </div>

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
        <div v-if="currentMode === 'edit' && selectedIds.length > 1" class="selection-action-bar" aria-label="Actions sélection multiples">
          <span class="selection-count">Sélection: {{ selectedIds.length }}</span>
          <button class="btn" @click="showGroupPicker = true">Grouper</button>
          <button class="btn" @click="toggleLockSelected">Verrouiller/Déverrouiller</button>
          <button class="btn btn--danger" @click="showDeleteSelectedModal = true">Supprimer</button>
        </div>
      </div>

      <!-- Menu latéral (visible seulement en mode Edit) -->
      <div v-show="currentMode === 'edit'" class="menu-section">
  <!-- Palette des composants -->
        <!-- Gestion des groupes -->
        <div class="group-manager">
          <h3>Groupes</h3>
          <div v-if="groupsList().length === 0">Aucun groupe défini</div>
          <ul>
            <li v-for="g in groupsList()" :key="g.name" style="margin-bottom:8px;">
              <strong>{{ g.name }}</strong> ({{ g.count }})
              <div style="margin-top:6px;">
                <button class="btn" @click="toggleLockGroup(g.name)">Toggle Lock</button>
                <button class="btn" @click="duplicateGroup(g.name)">Dupliquer</button>
                <button class="btn btn--danger" @click="promptDeleteGroup(g.name)">Supprimer</button>
              </div>
            </li>
          </ul>
        </div>

        <!-- Modal de confirmation pour suppression de groupe (offre choix: supprimer éléments ou garder) -->
        <ModalDialog v-if="showDeleteGroupModal" :aria-label="`Supprimer le groupe ${modalGroupName}`" @close="cancelDeleteGroup">
          <template #header>
            <h3>Supprimer le groupe</h3>
          </template>
          <div>
            <p>Supprimer le groupe '{{ modalGroupName }}' ?</p>
            <p style="margin-top:8px;color:#666;font-size:13px;">Choisissez si vous souhaitez supprimer également les éléments du groupe ou seulement l'étiquette.</p>
          </div>
          <template #footer>
            <button class="btn btn--danger" @click="() => confirmDeleteGroup(true)">Supprimer le groupe et ses éléments</button>
            <button class="btn" @click="() => confirmDeleteGroup(false)">Supprimer le groupe (conserver les éléments)</button>
            <button class="btn" @click="cancelDeleteGroup">Annuler</button>
          </template>
        </ModalDialog>

  <!-- Group picker modal -->
  <GroupPickerModal v-if="showGroupPicker" :groups="groupsList()" @select="(name) => { groupPickerSelected(name); }" @create="(name) => { groupPickerSelected(name); }" @close="() => { showGroupPicker = false; groupPickerTargetId.value = null; }" />

        <!-- Confirm delete selected modal -->
        <ConfirmModal v-if="showDeleteSelectedModal" title="Supprimer les éléments sélectionnés" :message="`Supprimer ${selectedIds.length} éléments sélectionnés ?`" confirm-label="Supprimer" @confirm="() => { deleteSelectedConfirmed(); }" @cancel="() => { showDeleteSelectedModal = false }" @close="() => { showDeleteSelectedModal = false }" />

        <ComponentPalette @drag-start="handleDragStart" @keyboard-place="handleKeyboardPlace" />

        <!-- Configuration du composant sélectionné -->
        <ComponentConfig 
          v-if="selectedComponent"
          :selected-component="selectedComponent"
          :used-ccs-counts="usedCCsCounts"
          @update="handleUpdate"
          @duplicate="handleDuplicate"
          @delete="handleDelete"
          @close="handleClose"
          @open-group-picker="() => { openGroupPickerForSelected(); }"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted, onUnmounted } from 'vue';
import GridCanvas from './components/GridCanvas.vue';
import MidiConfig from './components/MidiConfig.vue';
import ComponentPalette from './components/ComponentPalette.vue';
import ComponentConfig from './components/ComponentConfig.vue';
import GroupPickerModal from './components/GroupPickerModal.vue';
import ConfirmModal from './components/ConfirmModal.vue';
import ModalDialog from './components/ModalDialog.vue';
import { useMidi } from './composables/useMidi.js';

const { initializeMidi } = useMidi();

// État de l'application
const placedItems = ref([]);
const selectedComponent = ref(null);
const selectedIds = ref([]);
const currentMode = ref('edit'); // 'edit' ou 'run'
let nextId = 1;
const autosaveKey = 'midi-config-portal:autosave';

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
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
});

// Sauvegarder l'état dans l'historique
const saveToHistory = () => {
  const currentState = {
    placedItems: JSON.parse(JSON.stringify(placedItems.value)),
    nextId: nextId
  };
  
  // Supprimer les états futurs si on est au milieu de l'historique
  if (historyIndex.value < history.value.length - 1) {
    history.value = history.value.slice(0, historyIndex.value + 1);
  }
  
  // Ajouter le nouvel état
  history.value.push(currentState);
  historyIndex.value = history.value.length - 1;
  
  // Limiter la taille de l'historique
  if (history.value.length > maxHistorySize) {
    history.value.shift();
    historyIndex.value--;
  }
};

// Initialiser l'historique avec un état vide
saveToHistory();

// UNDO
const undo = () => {
  if (historyIndex.value > 0) {
    historyIndex.value--;
    const state = history.value[historyIndex.value];
    placedItems.value = JSON.parse(JSON.stringify(state.placedItems));
    nextId = state.nextId;
    selectedComponent.value = null;
  }
};

// REDO
const redo = () => {
  if (historyIndex.value < history.value.length - 1) {
    historyIndex.value++;
    const state = history.value[historyIndex.value];
    placedItems.value = JSON.parse(JSON.stringify(state.placedItems));
    nextId = state.nextId;
    selectedComponent.value = null;
  }
};

// Vérifier si UNDO/REDO sont possibles
const canUndo = () => historyIndex.value > 0;
const canRedo = () => historyIndex.value < history.value.length - 1;

// Export en JSON
const exportToJSON = () => {
  const data = {
    version: "1.0",
    placedItems: placedItems.value,
    nextId: nextId,
    timestamp: new Date().toISOString()
  };
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `midi-config-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Import depuis JSON
const importFromJSON = (event) => {
  const file = event.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);

      // Validation stricte simplifiée (pas de dépendance externe)
      const errors = validateConfig(data);
      if (errors.length) {
        alert('Fichier invalide:\n' + errors.join('\n'));
        return;
      }

      // Appliquer
      placedItems.value = data.placedItems;
      nextId = data.nextId || (Math.max(...data.placedItems.map(item => item.config.id || 0)) + 1);
      selectedComponent.value = null;

      // Ré-évaluer conflits CC
      computeUsedCCs();

      // Sauvegarder dans l'historique
      saveToHistory();

      console.log('Configuration importée avec succès');
    } catch (error) {
      alert('Erreur lors de l\'import du fichier: ' + error.message);
    }
  };
  reader.readAsText(file);
  
  // Reset le input file pour permettre l'import du même fichier
  event.target.value = '';
};

// Validation JSON minimale
const validateConfig = (data) => {
  const errors = [];
  if (!data || typeof data !== 'object') {
    errors.push('Le fichier doit contenir un objet JSON.');
    return errors;
  }
  if (!Array.isArray(data.placedItems)) {
    errors.push('Propriété `placedItems` manquante ou non-tableau.');
  } else {
    data.placedItems.forEach((it, idx) => {
      if (!it.type) errors.push(`Item #${idx} : type manquant.`);
      if (typeof it.x !== 'number' || typeof it.y !== 'number') errors.push(`Item #${idx} : x/y invalides.`);
      if (!it.config || typeof it.config !== 'object') errors.push(`Item #${idx} : config manquante.`);
      else {
        if (typeof it.config.id !== 'number') errors.push(`Item #${idx} : config.id manquant ou non-number.`);
        if (typeof it.config.ccNumber !== 'number') errors.push(`Item #${idx} : config.ccNumber manquant ou non-number.`);
      }
    });
  }
  return errors;
};

// Autosave localStorage
const saveAutosave = () => {
  try {
    const data = { placedItems: placedItems.value, nextId };
    localStorage.setItem(autosaveKey, JSON.stringify(data));
  } catch (e) {
    console.warn('Failed to autosave', e);
  }
};

const hasSavedSession = ref(!!localStorage.getItem(autosaveKey));

const restoreSession = () => {
  const raw = localStorage.getItem(autosaveKey);
  if (!raw) return alert('Aucune session sauvegardée trouvée.');
  if (!confirm('Restaurer la session sauvegardée ? Cela écrasera l\'état courant.')) return;
  try {
    const data = JSON.parse(raw);
    const errors = validateConfig(data);
    if (errors.length) return alert('Session corrompue:\n' + errors.join('\n'));
    placedItems.value = data.placedItems;
    nextId = data.nextId || (Math.max(...data.placedItems.map(item => item.config.id || 0)) + 1);
    selectedComponent.value = null;
    saveToHistory();
    computeUsedCCs();
    alert('Session restaurée');
  } catch (e) {
    alert('Impossible de restaurer la session: ' + e.message);
  }
};

// Compute used CCs counts for conflict detection
const usedCCsCounts = reactive({});
const computeUsedCCs = () => {
  Object.keys(usedCCsCounts).forEach(k => delete usedCCsCounts[k]);
  placedItems.value.forEach(it => {
    const cc = it?.config?.ccNumber;
    if (typeof cc === 'number') {
      usedCCsCounts[cc] = (usedCCsCounts[cc] || 0) + 1;
    }
  });
};

watch(placedItems, () => {
  computeUsedCCs();
  saveAutosave();
  hasSavedSession.value = !!localStorage.getItem(autosaveKey);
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

// Group management utilities
const groupsList = () => {
  const map = {};
  placedItems.value.forEach(it => {
    const g = it?.config?.group;
    if (g && g.trim().length) {
      if (!map[g]) map[g] = { name: g, count: 0 };
      map[g].count++;
    }
  });
  return Object.values(map);
};

const toggleLockGroup = (groupName) => {
  const anyLocked = placedItems.value.some(it => it.config.group === groupName && it.config.locked);
  placedItems.value.forEach(it => {
    if (it.config.group === groupName) it.config.locked = !anyLocked;
  });
  saveToHistory();
};

// Instead of immediate deletion, prompt the modal with choices
const promptDeleteGroup = (groupName) => {
  modalGroupName.value = groupName;
  showDeleteGroupModal.value = true;
};

// Confirm deletion: if deleteItems=true remove all items in group; otherwise remove the group tag from items
const confirmDeleteGroup = (deleteItems) => {
  const groupName = modalGroupName.value;
  if (deleteItems) {
    // remove all items that belong to the group
    for (let i = placedItems.value.length - 1; i >= 0; i--) {
      if (placedItems.value[i].config.group === groupName) placedItems.value.splice(i, 1);
    }
  } else {
    // remove the group property from members
    for (let i = placedItems.value.length - 1; i >= 0; i--) {
      const it = placedItems.value[i];
      if (it.config && it.config.group === groupName) {
        delete it.config.group;
      }
    }
  }

  showDeleteGroupModal.value = false;
  modalGroupName.value = '';
  computeUsedCCs();
  saveToHistory();
};

const cancelDeleteGroup = () => {
  showDeleteGroupModal.value = false;
  modalGroupName.value = '';
};

const duplicateGroup = (groupName) => {
  // build a new unique group name
  let base = `${groupName}_copy`;
  let newName = base;
  let idx = 1;
  const existingNames = new Set(placedItems.value.map(it => it.config.group).filter(Boolean));
  while (existingNames.has(newName)) {
    newName = `${base}_${idx++}`;
  }

  const toDup = placedItems.value.filter(it => it.config.group === groupName);
  const idMap = {};
  toDup.forEach(orig => {
    const copy = JSON.parse(JSON.stringify(orig));
    copy.config.id = nextId++;
    copy.x = copy.x + 30;
    copy.y = copy.y + 30;
    // ensure name unique
    copy.config.name = (copy.config.name || copy.type) + '_copy_' + copy.config.id;
    // assign to the newly created group
    copy.config.group = newName;
    placedItems.value.push(copy);
    idMap[orig.config.id] = copy.config.id;
  });
  saveToHistory();
};



const handleDrop = ({ type, x, y }) => {
  const newItem = createComponent(type, x, y);
  placedItems.value.push(newItem);
  saveToHistory(); // Sauvegarder après ajout
  console.log('Item dropped:', newItem);
};

const createComponent = (type, x, y) => {
  const config = {
    id: nextId++,
    name: `${type}_${nextId}`,
    ccNumber: getNextAvailableCC(), // Attribution automatique du prochain CC disponible
    bg: '#007bff', // Couleur de fond par défaut (bleu)
    ...getDefaultConfig(type)
  };

  return {
    type,
    x,
    y,
    config
  };
};

const getNextAvailableCC = () => {
  // Trouve le prochain numéro de CC disponible
  const usedCCs = placedItems.value.map(item => item.config.ccNumber).filter(cc => cc != null);
  for (let cc = 20; cc <= 119; cc++) {
    if (!usedCCs.includes(cc)) {
      return cc;
    }
  }
  return 20; // Fallback
};

const getDefaultConfig = (type) => {
  switch (type) {
    case 'slider':
    case 'rotary':
      return {
        min: 0,
        max: 127,
        default: 64,
        currentValue: 64,
        offset: 0
      };
    case 'dropdown':
      return {
        items: [
          { label: 'Option 1', value: 0 },
          { label: 'Option 2', value: 64 },
          { label: 'Option 3', value: 127 }
        ],
        selectedIndex: 0,
        default: 0,
        offset: 0
      };
    case 'button':
      return {
        isPressed: false,
        pressed: 127
      };
    case 'toggle_button':
      return {
        default: 0,
        isToggled: false,
        valueOn: 127,
        valueOff: 0
      };
    default:
      return { value: 64, min: 0, max: 127 };
  }
};

// Gestion de la sélection
const handleComponentClick = (component) => {
  selectedComponent.value = component;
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

// Actions for multi-selection
const groupSelected = () => {
  // Opened via modal now
  showGroupPicker.value = true;
};

const toggleLockSelected = () => {
  // If any selected item is unlocked, lock them all; otherwise unlock all
  const anyUnlocked = selectedIds.value.some(id => {
    const it = placedItems.value.find(p => p.config.id === id);
    return it && !it.config.locked;
  });
  selectedIds.value.forEach(id => {
    const it = placedItems.value.find(p => p.config.id === id);
    if (it) it.config.locked = anyUnlocked ? true : false;
  });
  saveToHistory();
};

const deleteSelected = () => {
  // Trigger confirm modal
  showDeleteSelectedModal.value = true;
};

// Called when the GroupPickerModal selects/creates a group name
const assignGroupToSelected = (name) => {
  if (!name) return;
  selectedIds.value.forEach(id => {
    const it = placedItems.value.find(p => p.config.id === id);
    if (it) it.config.group = name;
  });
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
  saveToHistory();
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
    duplicate.config.id = nextId++;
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