<template>
  <div v-if="selectedComponent" class="config-section">
    <h3>Configuration</h3>
    <div class="info-panel">
      <p><strong>💡 Info:</strong> Les contrôleurs MIDI (CC numbers) permettent d'identifier chaque paramètre. 
      Chaque composant envoie des messages MIDI sur le canal et le contrôleur spécifiés.</p>
    </div>
    <div class="config-panel">
      <h4>{{ selectedComponent.config.name || selectedComponent.type }}</h4>
      
      <!-- Configuration pour Slider -->
      <div v-if="selectedComponent.type === 'slider'">
        <div class="config-row">
          <label>Valeur courante:</label>
          <input 
            v-model="currentValue" 
            type="range"
            :min="minValue"
            :max="maxValue"
            @input="updateComponent"
          >
          <span>{{ currentValue }}</span>
        </div>
        
        <div class="config-row">
          <label>Min:</label>
          <input 
            v-model="minValue" 
            type="number" 
            min="0" 
            max="127"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Max:</label>
          <input 
            v-model="maxValue" 
            type="number" 
            min="0" 
            max="127"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Offset:</label>
          <input 
            v-model="offset" 
            type="number" 
            min="-127" 
            max="127"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Rotary -->
      <div v-else-if="selectedComponent.type === 'rotary'">
        <div class="config-row">
          <label>Valeur courante:</label>
          <input 
            v-model="currentValue" 
            type="range"
            :min="minValue"
            :max="maxValue"
            @input="updateComponent"
          >
          <span>{{ currentValue }}</span>
        </div>
        
        <div class="config-row">
          <label>Min:</label>
          <input 
            v-model="minValue" 
            type="number" 
            min="0" 
            max="127"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Max:</label>
          <input 
            v-model="maxValue" 
            type="number" 
            min="0" 
            max="127"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Offset:</label>
          <input 
            v-model="offset" 
            type="number" 
            min="-127" 
            max="127"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Dropdown -->
      <div v-else-if="selectedComponent.type === 'dropdown'">
        <div class="config-row">
          <label>Options:</label>
        </div>
        <div class="dropdown-options">
          <div 
            v-for="(item, index) in items" 
            :key="index"
            class="dropdown-option"
          >
            <input 
              :value="item"
              type="text"
              placeholder="Option"
              class="option-input"
              @input="updateDropdownItem(index, $event.target.value)"
              @change="updateComponent"
            >
            <button 
              v-if="items.length > 1"
              class="remove-option-btn"
              @click="removeDropdownOption(index)"
            >
              ✕
            </button>
          </div>
          <button class="add-option-btn" @click="addDropdownOption">
            + Ajouter option
          </button>
        </div>
        
        <div class="config-row">
          <label>Sélectionné:</label>
          <select v-model="selectedIndex" @change="updateComponent">
            <option 
              v-for="(item, index) in items" 
              :key="index" 
              :value="index"
            >
              {{ item }}
            </option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Button -->
      <div v-else-if="selectedComponent.type === 'button'">
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Toggle Button -->
      <div v-else-if="selectedComponent.type === 'toggle_button'">
        <div class="config-row">
          <label>Mode:</label>
          <select v-model="mode" @change="updateComponent">
            <option value="toggle">Toggle (On/Off)</option>
            <option value="momentary">Momentané</option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Valeur On:</label>
          <input 
            v-model="valueOn" 
            type="number" 
            min="0" 
            max="127"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Valeur Off:</label>
          <input 
            v-model="valueOff" 
            type="number" 
            min="0" 
            max="127"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Increment Button -->
      <div v-else-if="selectedComponent.type === 'increment_button'">
        <div class="config-row">
          <label>Valeur courante:</label>
          <span class="value-display">{{ currentValue || 0 }}</span>
        </div>
        
        <div class="config-row">
          <label>Offset:</label>
          <input 
            v-model="offset" 
            type="number" 
            min="-127" 
            max="127"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label>Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            @change="updateComponent"
          >
        </div>
      </div>
      
      <!-- Configuration MIDI commune à tous les types -->
      <div class="midi-section">
        <h5>Configuration MIDI</h5>
        
        <div class="config-row">
          <label>Contrôleur MIDI:</label>
          <select v-model="ccNumber" @change="updateComponent">
            <option v-for="controller in getAllControllers()" :key="controller.cc" :value="controller.cc">
              CC{{ controller.cc }} - {{ controller.name }}
            </option>
          </select>
        </div>
        
        <div class="config-row">
          <label>Nom:</label>
          <input 
            v-model="componentName" 
            type="text"
            placeholder="Nom du composant"
            @change="updateComponent"
          >
        </div>
      </div>

      <div class="config-actions">
        <button class="duplicate-btn" @click="duplicateComponent">
          📋 Dupliquer
        </button>
        <button class="delete-btn" @click="deleteComponent">
          🗑️ Supprimer
        </button>
        <button class="close-btn" @click="closeConfig">
          Fermer
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useMidi } from '../composables/useMidi.js';

const props = defineProps({
  selectedComponent: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['update', 'duplicate', 'delete', 'close']);

const { getAllControllers } = useMidi();

// Computed properties avec getter/setter pour éviter la mutation des props
const currentValue = computed({
  get: () => props.selectedComponent?.config?.currentValue || 0,
  set: (value) => updateProperty('currentValue', value)
});

const minValue = computed({
  get: () => props.selectedComponent?.config?.minValue || 0,
  set: (value) => updateProperty('minValue', parseInt(value))
});

const maxValue = computed({
  get: () => props.selectedComponent?.config?.maxValue || 127,
  set: (value) => updateProperty('maxValue', parseInt(value))
});

const offset = computed({
  get: () => props.selectedComponent?.config?.offset || 0,
  set: (value) => updateProperty('offset', parseInt(value))
});

const color = computed({
  get: () => props.selectedComponent?.config?.color || '#007bff',
  set: (value) => updateProperty('color', value)
});

const items = computed({
  get: () => props.selectedComponent?.config?.items || [],
  set: (value) => updateProperty('items', value)
});

const selectedIndex = computed({
  get: () => props.selectedComponent?.config?.selectedIndex || 0,
  set: (value) => updateProperty('selectedIndex', parseInt(value))
});

const mode = computed({
  get: () => props.selectedComponent?.config?.mode || 'toggle',
  set: (value) => updateProperty('mode', value)
});

const valueOn = computed({
  get: () => props.selectedComponent?.config?.valueOn || 127,
  set: (value) => updateProperty('valueOn', parseInt(value))
});

const valueOff = computed({
  get: () => props.selectedComponent?.config?.valueOff || 0,
  set: (value) => updateProperty('valueOff', parseInt(value))
});

const ccNumber = computed({
  get: () => props.selectedComponent?.config?.ccNumber || 1,
  set: (value) => updateProperty('ccNumber', parseInt(value))
});

const componentName = computed({
  get: () => props.selectedComponent?.config?.name || '',
  set: (value) => updateProperty('name', value)
});

// Fonction helper pour mettre à jour les propriétés
const updateProperty = (property, value) => {
  if (props.selectedComponent) {
    emit('update', {
      ...props.selectedComponent,
      config: {
        ...props.selectedComponent.config,
        [property]: value
      }
    });
  }
};

const updateComponent = () => {
  emit('update', props.selectedComponent);
};

const duplicateComponent = () => {
  emit('duplicate');
};

const deleteComponent = () => {
  emit('delete');
};

const closeConfig = () => {
  emit('close');
};

// Gestion des options du dropdown
const updateDropdownItem = (index, value) => {
  if (props.selectedComponent?.config?.items) {
    const newItems = [...props.selectedComponent.config.items];
    newItems[index] = value;
    updateProperty('items', newItems);
  }
};

const addDropdownOption = () => {
  if (props.selectedComponent?.config?.items) {
    const newItems = [...props.selectedComponent.config.items];
    newItems.push(`Option ${newItems.length + 1}`);
    updateProperty('items', newItems);
  }
};

const removeDropdownOption = (index) => {
  if (props.selectedComponent?.config?.items && props.selectedComponent.config.items.length > 1) {
    const newItems = [...props.selectedComponent.config.items];
    newItems.splice(index, 1);
    
    // Ajuster l'index sélectionné si nécessaire
    let newSelectedIndex = props.selectedComponent.config.selectedIndex;
    if (newSelectedIndex >= newItems.length) {
      newSelectedIndex = newItems.length - 1;
    }
    
    emit('update', {
      ...props.selectedComponent,
      config: {
        ...props.selectedComponent.config,
        items: newItems,
        selectedIndex: newSelectedIndex
      }
    });
  }
};
</script>

<style scoped>
.config-section {
  margin-top: 5px;
  padding-top: 5px;
  border-top: 1px solid #eee;
}

.info-panel {
  background-color: #e3f2fd;
  padding: 8px;
  border-radius: 5px;
  margin-bottom: 10px;
  border-left: 4px solid #2196F3;
}

.info-panel p {
  margin: 0;
  font-size: 12px;
  color: #1565C0;
}

.config-panel {
  background-color: #f8f9fa;
  padding: 12px;
  border-radius: 5px;
  border: 1px solid #dee2e6;
}

.config-panel h4 {
  margin-top: 0;
  margin-bottom: 10px;
  color: #007bff;
  text-transform: capitalize;
}

.midi-section {
  margin-top: 15px;
  padding-top: 10px;
  border-top: 1px solid #dee2e6;
}

.midi-section h5 {
  margin: 0 0 10px 0;
  color: #6c757d;
  font-size: 12px;
  text-transform: uppercase;
  font-weight: bold;
}

.config-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  gap: 10px;
}

.config-row label {
  min-width: 80px;
  font-size: 12px;
  font-weight: bold;
  color: #333;
}

.config-row input, .config-row select {
  flex: 1;
  padding: 4px 8px;
  border: 1px solid #ccc;
  border-radius: 3px;
  font-size: 12px;
}

.config-row input[type="range"] {
  flex: 2;
}

.config-row input[type="color"] {
  width: 40px;
  height: 30px;
  padding: 0;
  border: none;
  border-radius: 3px;
  cursor: pointer;
}

.config-row span {
  min-width: 30px;
  text-align: center;
  font-size: 12px;
  color: #666;
}

.value-display {
  font-weight: bold;
  color: #007bff;
  background-color: #e7f1ff;
  padding: 4px 8px;
  border-radius: 3px;
}

/* Styles pour les options du dropdown */
.dropdown-options {
  width: 100%;
  margin-left: 90px;
}

.dropdown-option {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 5px;
}

.option-input {
  flex: 1;
  padding: 4px 8px;
  border: 1px solid #ccc;
  border-radius: 3px;
  font-size: 12px;
}

.remove-option-btn {
  background-color: #dc3545;
  color: white;
  border: none;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
}

.remove-option-btn:hover {
  background-color: #c82333;
}

.add-option-btn {
  background-color: #28a745;
  color: white;
  border: none;
  padding: 4px 8px;
  border-radius: 3px;
  cursor: pointer;
  font-size: 11px;
  transition: background-color 0.2s;
  margin-top: 5px;
}

.add-option-btn:hover {
  background-color: #218838;
}

.config-actions {
  margin-top: 15px;
  display: flex;
  gap: 10px;
}

.duplicate-btn, .delete-btn, .close-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.2s;
}

.duplicate-btn {
  background-color: #28a745;
  color: white;
}

.duplicate-btn:hover {
  background-color: #218838;
}

.delete-btn {
  background-color: #dc3545;
  color: white;
}

.delete-btn:hover {
  background-color: #c82333;
}

.close-btn {
  background-color: #6c757d;
  color: white;
}

.close-btn:hover {
  background-color: #5a6268;
}
</style>
