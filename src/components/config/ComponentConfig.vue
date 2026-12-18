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
        :locked="locked"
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

      <div v-if="selectedComponent.type !== 'label'" class="config-row">
        <label class="config-row__label" for="titleFontSizeInput"
          >Title Size:</label
        >
        <input
          id="titleFontSizeInput"
          type="number"
          min="8"
          max="32"
          class="config-row__input"
          :value="titleFontSize"
          :disabled="locked"
          @change="
            updateProperty(
              'titleFontSize',
              Number.parseInt(($event.target as HTMLInputElement).value, 10) ||
                12
            )
          "
        />
      </div>

      <div class="config-row">
        <span class="config-row__label">Group:</span>
        <div class="group-picker-row">
          <span v-if="groupName" class="group-badge">{{ groupName }}</span>
          <button
            v-else
            type="button"
            class="btn btn--surface"
            :disabled="locked"
            @click="openGroupPicker"
          >
            Select
          </button>
          <button
            v-if="groupName"
            type="button"
            class="btn btn--surface"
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
          <span class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiContentCopy" :size="14" />
            <span>Duplicate</span>
          </span>
        </button>
        <button
          class="btn btn--delete"
          :disabled="locked"
          @click="deleteComponent"
        >
          <span class="btn-icon-label">
            <svg-icon type="mdi" :path="mdiDelete" :size="14" />
            <span>Delete</span>
          </span>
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
import { mdiContentCopy, mdiDelete } from "@mdi/js";

import type { PlacedItem } from "@/types/config.d";

const props = defineProps<{
  selectedComponent?: PlacedItem | null;
  usedCcsCounts?: Record<number, number>;
}>();

const emit = defineEmits([
  "update",
  "duplicate",
  "delete",
  "close",
  "open-group-picker",
]);

const { getAllControllers } = useMidi();

import useComponentConfigProps from "@/composables/useComponentConfigProp";

const selectedCompRef = computed(() => props.selectedComponent ?? null);

const compProps = useComponentConfigProps(selectedCompRef) as ReturnType<
  typeof useComponentConfigProps
>;

const currentValue =
  compProps.currentValue as unknown as import("vue").WritableComputedRef<number>;
const min =
  compProps.min as unknown as import("vue").WritableComputedRef<number>;
const max =
  compProps.max as unknown as import("vue").WritableComputedRef<number>;
const offset =
  compProps.offset as unknown as import("vue").WritableComputedRef<number>;
const bg = compProps.bg as unknown as import("vue").WritableComputedRef<string>;
const items = compProps.items as unknown as import("vue").WritableComputedRef<
  import("@/types/config.d").DropdownItem[]
>;
const selectedIndex =
  compProps.selectedIndex as unknown as import("vue").WritableComputedRef<number>;
const valueOn =
  compProps.valueOn as unknown as import("vue").WritableComputedRef<number>;
const valueOff =
  compProps.valueOff as unknown as import("vue").WritableComputedRef<number>;
const pressed =
  compProps.pressed as unknown as import("vue").WritableComputedRef<number>;
const defaultVal =
  compProps.defaultVal as unknown as import("vue").WritableComputedRef<number>;
const ccNumber =
  compProps.ccNumber as unknown as import("vue").WritableComputedRef<number>;
const componentName =
  compProps.componentName as unknown as import("vue").WritableComputedRef<string>;
const locked =
  compProps.locked as unknown as import("vue").WritableComputedRef<boolean>;
const groupName =
  compProps.groupName as unknown as import("vue").WritableComputedRef<string>;
const text =
  compProps.text as unknown as import("vue").WritableComputedRef<string>;
const textColor =
  compProps.textColor as unknown as import("vue").WritableComputedRef<string>;
const fontSize =
  compProps.fontSize as unknown as import("vue").WritableComputedRef<number>;
const titleFontSize =
  compProps.titleFontSize as unknown as import("vue").WritableComputedRef<number>;
const isCCConflict =
  compProps.isCCConflict as unknown as import("vue").ComputedRef<boolean>;
const updateProperty = compProps.updateProperty as unknown as (
  k: string,
  v: unknown
) => void;
const updateDropdownItem = compProps.updateDropdownItem as unknown as (
  i: number,
  f: string,
  v: unknown
) => void;
const addDropdownOption = compProps.addDropdownOption as unknown as () => void;
const removeDropdownOption = compProps.removeDropdownOption as unknown as (
  i: number
) => void;

const duplicateComponent = () => emit("duplicate");
const deleteComponent = () => emit("delete");
const closeConfig = () => emit("close");
const openGroupPicker = () => emit("open-group-picker");
const clearGroup = () => updateProperty("group", "");
</script>

<style scoped>
.btn-icon-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.group-picker-row {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-left: auto;
}
.group-badge {
  font-weight: 600;
  color: var(--color-primary);
  font-size: 13px;
}
</style>
