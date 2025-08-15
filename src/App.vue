<script setup>
import { ref, reactive, watch, onMounted, onUnmounted } from 'vue';
import GridCanvas from './components/GridCanvas.vue';
import MidiConfig from './components/MidiConfig.vue';
import ComponentPalette from './components/ComponentPalette.vue';
import ComponentConfig from './components/ComponentConfig.vue';
import { useMidi } from './composables/useMidi.js';

const { initializeMidi } = useMidi();

// État de l'application
const placedItems = ref([]);
const selectedComponent = ref(null);
const currentMode = ref('edit'); // 'edit' ou 'run'
let nextId = 1;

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
      
      if (data.placedItems && Array.isArray(data.placedItems)) {
        placedItems.value = data.placedItems;
        nextId = data.nextId || (Math.max(...data.placedItems.map(item => item.config.id || 0)) + 1);
        selectedComponent.value = null;
        
        // Sauvegarder dans l'historique
        saveToHistory();
        
        console.log('Configuration importée avec succès');
      } else {
        throw new Error('Format de fichier invalide');
      }
    } catch (error) {
      alert('Erreur lors de l\'import du fichier: ' + error.message);
    }
  };
  reader.readAsText(file);
  
  // Reset le input file pour permettre l'import du même fichier
  event.target.value = '';
};

// Gestion du drag & drop
const handleDragStart = (type) => {
  console.log('Drag started:', type);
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
    color: '#007bff', // Couleur par défaut (bleu)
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
        minValue: 0,
        maxValue: 127,
        defaultValue: 64,
        currentValue: 64,
        offset: 0  // Propriété d'offset maintenue
      };
    case 'dropdown':
      return { 
        items: ['Option 1', 'Option 2', 'Option 3'],
        selectedIndex: 0,
        offset: 0
      };
    case 'button':
      return { 
        isPressed: false
      };
    case 'toggle_button':
      return { 
        defaultValue: 0,
        isToggled: false
      };
    case 'increment_button':
      return { 
        defaultValue: 0,
        currentValue: 0,
        offset: 0
      };
    default:
      return { value: 64, min: 0, max: 127 };
  }
};

// Gestion de la sélection
const handleComponentClick = (component) => {
  selectedComponent.value = component;
};

// Gestion de la configuration
const handleUpdate = () => {
  // Force la mise à jour du canvas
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
            class="history-btn"
            title="Annuler (Ctrl+Z)"
            @click="undo"
          >
            ↶ Annuler
          </button>
          <button 
            :disabled="!canRedo()" 
            class="history-btn"
            title="Refaire (Ctrl+Y)"
            @click="redo"
          >
            ↷ Refaire
          </button>
        </div>

        <!-- Mode Switch -->
        <div class="mode-controls">
          <button 
            :class="['mode-btn', currentMode === 'edit' ? 'edit-mode' : 'run-mode']" 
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
            class="file-btn export-btn" 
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
            class="file-btn import-btn" 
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
          :current-mode="currentMode"
          @component-click="handleComponentClick"
          @drop="handleDrop"
          @update="handleUpdate"
        />
      </div>

      <!-- Menu latéral (visible seulement en mode Edit) -->
      <div v-show="currentMode === 'edit'" class="menu-section">
        <!-- Palette des composants -->
        <ComponentPalette @drag-start="handleDragStart" />

        <!-- Configuration du composant sélectionné -->
        <ComponentConfig 
          v-if="selectedComponent"
          :selected-component="selectedComponent"
          @update="handleUpdate"
          @duplicate="handleDuplicate"
          @delete="handleDelete"
          @close="handleClose"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f0f0f0;
}

.header-section {
  background-color: #fff;
  border-bottom: 1px solid #eee;
  padding: 10px 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.header-controls {
  display: flex;
  align-items: center;
  gap: 20px;
}

.history-controls, .file-controls, .mode-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.history-btn, .file-btn, .mode-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.history-btn {
  background-color: #17a2b8;
  color: white;
}

.history-btn:hover:not(:disabled) {
  background-color: #138496;
}

.history-btn:disabled {
  background-color: #6c757d;
  cursor: not-allowed;
  opacity: 0.6;
}

.file-btn {
  color: white;
}

.export-btn {
  background-color: #28a745;
}

.export-btn:hover {
  background-color: #218838;
}

.import-btn {
  background-color: #007bff;
}

.import-btn:hover {
  background-color: #0056b3;
}

.mode-btn {
  color: white;
  font-weight: bold;
  border: 2px solid transparent;
}

.mode-btn.edit-mode {
  background-color: #fd7e14;
  border-color: #e65100;
}

.mode-btn.edit-mode:hover {
  background-color: #e65100;
}

.mode-btn.run-mode {
  background-color: #198754;
  border-color: #146c43;
}

.mode-btn.run-mode:hover {
  background-color: #146c43;
}

.main-container {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.canvas-section {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #e9e9e9;
  position: relative;
}

.menu-section {
  width: 300px;
  min-width: 300px;
  background-color: #f9f9f9;
  border-left: 1px solid #eee;
  overflow-y: auto;
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
</style>