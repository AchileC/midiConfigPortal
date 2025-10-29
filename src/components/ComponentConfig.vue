<template>
  <div v-if="selectedComponent" class="config-section">
    <ComponentConfigHeader
      :selected-component="selectedComponent"
      @duplicate="duplicateComponent"
      @delete="deleteComponent"
      @close="closeConfig"
    />
    <div class="config-panel">
      <ConfigSlider
        v-if="selectedComponent.type === 'slider'"
        v-model:current-value="currentValue"
        v-model:min="min"
        v-model:max="max"
        v-model:offset="offset"
        v-model:bg="bg"
        :locked="locked"
      />

      <ConfigRotary
        v-else-if="selectedComponent.type === 'rotary'"
        v-model:current-value="currentValue"
        v-model:min="min"
        v-model:max="max"
        v-model:offset="offset"
        v-model:bg="bg"
        :locked="locked"
      />

      <ConfigDropdown
        v-else-if="selectedComponent.type === 'dropdown'"
        v-model:items="items"
        v-model:selected-index="selectedIndex"
        v-model:offset="offset"
        v-model:bg="bg"
        :locked="locked"
      />

      <ConfigButton
        v-else-if="selectedComponent.type === 'button'"
        v-model:bg="bg"
        v-model:pressed="pressed"
      />

      <ConfigToggleButton
        v-else-if="selectedComponent.type === 'toggle_button'"
        v-model:default-val="defaultVal"
        v-model:value-on="valueOn"
        v-model:value-off="valueOff"
        v-model:bg="bg"
        :locked="locked"
      />

      <ComponentConfigMidi
        :selected-component="selectedComponent"
        :controllers="getAllControllers()"
        :used-ccs-counts="usedCcsCounts"
        :update-property="updateProperty"
      />

      <div class="config-row">
        <label class="config-row__label" for="lockInput">Verrouiller:</label>
        <input
          id="lockInput"
          v-model="locked"
          type="checkbox"
          :aria-label="'Verrouiller ' + (selectedComponent?.config?.name || '')"
          :disabled="false"
        />
      </div>

      <div class="config-row">
        <label class="config-row__label" for="groupInput"
          >Groupe (optionnel):</label
        >
        <div style="display: flex; gap: 8px; align-items: center">
          <span v-if="groupName" style="font-weight: 600">{{ groupName }}</span>
          <button
            class="btn btn--primary"
            :disabled="locked"
            @click="openGroupPicker"
          >
            Sélectionner
          </button>
          <button
            v-if="groupName"
            class="btn btn--primary"
            :disabled="locked"
            @click="clearGroup"
          >
            Effacer
          </button>
        </div>
      </div>

      <div class="config-actions">
        <button
          class="btn btn--duplicate"
          :disabled="locked"
          @click="duplicateComponent"
        >
          📋 Dupliquer
        </button>
        <button
          class="btn btn--delete"
          :disabled="locked"
          @click="deleteComponent"
        >
          🗑️ Supprimer
        </button>
        <button class="btn btn--close" @click="closeConfig">Fermer</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useMidi } from "../composables/useMidi.js";
import ComponentConfigHeader from "./ComponentConfigHeader.vue";
import ComponentConfigMidi from "./ComponentConfigMidi.vue";
import ConfigSlider from "./ConfigSlider.vue";
import ConfigRotary from "./ConfigRotary.vue";
import ConfigDropdown from "./ConfigDropdown.vue";
import ConfigButton from "./ConfigButton.vue";
import ConfigToggleButton from "./ConfigToggleButton.vue";

const props = defineProps({
  selectedComponent: {
    type: Object,
    default: null,
  },
  usedCcsCounts: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits([
  "update",
  "duplicate",
  "delete",
  "close",
  "open-group-picker",
]);

const { getAllControllers } = useMidi();

import useComponentConfigProps from "../composables/useComponentConfigProp";

const selectedCompRef = computed(() => props.selectedComponent);

const {
  currentValue,
  min,
  max,
  offset,
  bg,
  items,
  selectedIndex,
  valueOn,
  valueOff,
  pressed,
  defaultVal,
  ccNumber,
  componentName,
  locked,
  groupName,
  isCCConflict,
  updateProperty,
  updateDropdownItem,
  addDropdownOption,
  removeDropdownOption,
} = useComponentConfigProps(selectedCompRef);

const duplicateComponent = () => emit("duplicate");
const deleteComponent = () => emit("delete");
const closeConfig = () => emit("close");
const openGroupPicker = () => emit("open-group-picker");
const clearGroup = () => updateProperty("group", "");
</script>
