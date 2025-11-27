<template>
  <div v-if="selectedComponent" class="config-section">
    <ComponentConfigHeader
      :selected-component="selectedComponent"
      :component-name="componentName"
      :update-property="updateProperty"
      :locked="locked"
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

      <ConfigLabel
        v-else-if="selectedComponent.type === 'label'"
        v-model:text="text"
        v-model:text-color="textColor"
        v-model:bg="bg"
        v-model:font-size="fontSize"
        :locked="locked"
      />

      <ComponentConfigMidi
        v-if="selectedComponent.type !== 'label'"
        :selected-component="selectedComponent"
        :controllers="getAllControllers()"
        :used-ccs-counts="usedCcsCounts"
        :update-property="updateProperty"
      />

      <div class="config-row">
        <label class="config-row__label" for="groupInput">Group:</label>
        <div
          style="
            display: flex;
            gap: 8px;
            align-items: center;
            margin-left: auto;
          "
        >
          <span v-if="groupName" style="font-weight: 600">{{ groupName }}</span>
          <button
            v-else
            class="btn btn--primary"
            :disabled="locked"
            @click="openGroupPicker"
          >
            Select
          </button>
          <button
            v-if="groupName"
            class="btn btn--primary"
            :disabled="locked"
            @click="clearGroup"
          >
            Clear
          </button>
        </div>
      </div>

      <div class="config-actions">
        <button
          class="btn btn--duplicate"
          :disabled="locked"
          @click="duplicateComponent"
        >
          📋 Duplicate
        </button>
        <button
          class="btn btn--delete"
          :disabled="locked"
          @click="deleteComponent"
        >
          🗑️ Delete
        </button>
        <button class="btn btn--close" @click="closeConfig">Close</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useMidi } from "@/composables/useMidi.js";
import ComponentConfigHeader from "./ComponentConfigHeader.vue";
import ComponentConfigMidi from "./ComponentConfigMidi.vue";
import ConfigSlider from "@/components/atoms/ConfigSlider.vue";
import ConfigRotary from "@/components/atoms/ConfigRotary.vue";
import ConfigDropdown from "@/components/atoms/ConfigDropdown.vue";
import ConfigButton from "@/components/atoms/ConfigButton.vue";
import ConfigToggleButton from "@/components/atoms/ConfigToggleButton.vue";
import ConfigLabel from "@/components/atoms/ConfigLabel.vue";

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

import useComponentConfigProps from "@/composables/useComponentConfigProp.js";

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
  text,
  textColor,
  fontSize,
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
