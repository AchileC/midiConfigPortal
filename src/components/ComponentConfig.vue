<template>
  <div v-if="selectedComponent" class="config-section">
    <h3>Configuration</h3>
    <div class="config-panel">
      <h4>{{ selectedComponent.config.name || selectedComponent.type }}</h4>
      
      <!-- Configuration pour Slider -->
      <div v-if="selectedComponent.type === 'slider'">
        <div class="config-row">
          <label class="config-row__label">Valeur courante:</label>
          <input 
            v-model="currentValue" 
            type="range"
            class="config-row__input config-row__input--range"
            :min="minValue"
            :max="maxValue"
            :disabled="locked"
            @input="updateComponent"
          >
          <span class="config-row__value">{{ currentValue }}</span>
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Min:</label>
          <input 
            v-model="minValue" 
            type="number" 
            class="config-row__input"
            min="0" 
            max="127"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Max:</label>
          <input 
            v-model="maxValue" 
            type="number" 
            class="config-row__input"
            min="0" 
            max="127"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Offset:</label>
          <input 
            v-model="offset" 
            type="number" 
            class="config-row__input"
            min="-127" 
            max="127"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            class="config-row__input config-row__input--color"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Rotary -->
      <div v-else-if="selectedComponent.type === 'rotary'">
        <div class="config-row">
          <label class="config-row__label">Valeur courante:</label>
          <input 
            v-model="currentValue" 
            type="range"
            class="config-row__input config-row__input--range"
            :min="minValue"
            :max="maxValue"
            :disabled="locked"
            @input="updateComponent"
          >
          <span class="config-row__value">{{ currentValue }}</span>
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Min:</label>
          <input 
            v-model="minValue" 
            type="number" 
            class="config-row__input"
            min="0" 
            max="127"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Max:</label>
          <input 
            v-model="maxValue" 
            type="number" 
            class="config-row__input"
            min="0" 
            max="127"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Offset:</label>
          <input 
            v-model="offset" 
            type="number" 
            class="config-row__input"
            min="-127" 
            max="127"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            class="config-row__input config-row__input--color"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Dropdown -->
      <div v-else-if="selectedComponent.type === 'dropdown'">
        <div class="config-row">
          <label class="config-row__label">Options:</label>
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
              :disabled="locked"
              @input="updateDropdownItem(index, $event.target.value)"
              @change="updateComponent"
            >
            <button 
              v-if="items.length > 1"
              class="btn btn--remove-option"
              :disabled="locked"
              @click="removeDropdownOption(index)"
            >
              ✕
            </button>
          </div>
          <button class="btn btn--add-option" :disabled="locked" @click="addDropdownOption">
            + Ajouter option
          </button>
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Sélectionné:</label>
          <select v-model="selectedIndex" class="config-row__input" :disabled="locked" @change="updateComponent">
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
          <label class="config-row__label">Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            class="config-row__input config-row__input--color"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Button -->
      <div v-else-if="selectedComponent.type === 'button'">
        <div class="config-row">
          <label class="config-row__label">Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            class="config-row__input config-row__input--color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Toggle Button -->
      <div v-else-if="selectedComponent.type === 'toggle_button'">
        <div class="config-row">
          <label class="config-row__label">Mode:</label>
          <select v-model="mode" class="config-row__input" :disabled="locked" @change="updateComponent">
            <option value="toggle">Toggle (On/Off)</option>
            <option value="momentary">Momentané</option>
          </select>
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Valeur On:</label>
          <input 
            v-model="valueOn" 
            type="number" 
            class="config-row__input"
            min="0" 
            max="127"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Valeur Off:</label>
          <input 
            v-model="valueOff" 
            type="number" 
            class="config-row__input"
            min="0" 
            max="127"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            class="config-row__input config-row__input--color"
            @change="updateComponent"
          >
        </div>
      </div>

      <!-- Configuration pour Increment Button -->
      <div v-else-if="selectedComponent.type === 'increment_button'">
        <div class="config-row">
          <label class="config-row__label">Valeur courante:</label>
          <span class="value-display">{{ currentValue || 0 }}</span>
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Offset:</label>
          <input 
            v-model="offset" 
            type="number" 
            class="config-row__input"
            min="-127" 
            max="127"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
        
        <div class="config-row">
          <label class="config-row__label">Couleur:</label>
          <input 
            v-model="color" 
            type="color"
            class="config-row__input config-row__input--color"
            :disabled="locked"
            @change="updateComponent"
          >
        </div>
      </div>
      
      <!-- Configuration MIDI commune à tous les types -->
      <div class="midi-section">
        <h5>Configuration MIDI</h5>
        
        <div class="config-row">
          <label class="config-row__label">Contrôleur MIDI:</label>
          <select v-model="ccNumber" class="config-row__input" :aria-label="'Choisir CC pour ' + (selectedComponent?.config?.name || selectedComponent?.type)" :disabled="locked" @change="updateComponent">
            <option v-for="controller in getAllControllers()" :key="controller.cc" :value="controller.cc">
              CC{{ controller.cc }} - {{ controller.name }}
            </option>
          </select>
          <output v-if="isCCConflict" class="cc-warning" aria-live="polite" style="color:#b44; margin-top:6px;">⚠ CC déjà utilisé par un autre composant</output>
        </div>
        
        <div class="config-row">
          <label class="config-row__label" for="componentNameInput">Nom:</label>
          <input 
            id="componentNameInput"
            v-model="componentName" 
            type="text"
            class="config-row__input"
            placeholder="Nom du composant"
            @change="updateComponent"
          >
        </div>
      </div>

      <div class="config-row">
        <label class="config-row__label" for="lockInput">Verrouiller:</label>
        <input id="lockInput" v-model="locked" type="checkbox" :aria-label="'Verrouiller ' + (selectedComponent?.config?.name || '')" :disabled="false" @change="updateComponent">
      </div>

      <div class="config-row">
        <label class="config-row__label" for="groupInput">Groupe (optionnel):</label>
        <div style="display:flex; gap:8px; align-items:center;">
          <span v-if="groupName" style="font-weight:600;">{{ groupName }}</span>
          <button class="btn" :disabled="locked" @click="openGroupPicker">Sélectionner</button>
          <button v-if="groupName" class="btn" :disabled="locked" @click="clearGroup">Effacer</button>
        </div>
      </div>

      <div class="config-actions">
        <button class="btn btn--duplicate" :disabled="locked" @click="duplicateComponent">
          📋 Dupliquer
        </button>
        <button class="btn btn--delete" :disabled="locked" @click="deleteComponent">
          🗑️ Supprimer
        </button>
        <button class="btn btn--close" @click="closeConfig">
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
  },
  usedCcsCounts: {
    type: Object,
    default: () => ({})
  }
});

const emit = defineEmits(['update', 'duplicate', 'delete', 'close', 'open-group-picker']);

const { getAllControllers } = useMidi();

const currentValue = computed({
  get: () => props.selectedComponent?.config?.currentValue || 0,
  set: (value) => updateProperty('currentValue', parseInt(value))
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

const isCCConflict = computed(() => {
  const cc = ccNumber.value;
  if (!props.selectedComponent) return false;
  return props.usedCcsCounts && props.usedCcsCounts[cc] > 1;
});

// Lock and group
const locked = computed({
  get: () => props.selectedComponent?.config?.locked || false,
  set: (value) => updateProperty('locked', !!value)
});

const groupName = computed({
  get: () => props.selectedComponent?.config?.group || '',
  set: (value) => updateProperty('group', value)
});

// Fonction helper pour mettre à jour les propriétés
const updateProperty = (property, value) => {
  if (props.selectedComponent) {
    const updatedComponent = {
      ...props.selectedComponent,
      config: {
        ...props.selectedComponent.config,
        [property]: value
      }
    };
    // Émettre le composant mis à jour au lieu de juste déclencher l'événement
    emit('update', updatedComponent);
  }
};

// Fonction pour les événements @change et @input
const updateComponent = () => {
  if (props.selectedComponent) {
    // Émettre le composant actuel pour forcer la mise à jour
    emit('update', props.selectedComponent);
  }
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

const openGroupPicker = () => {
  emit('open-group-picker');
};

const clearGroup = () => {
  updateProperty('group', '');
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