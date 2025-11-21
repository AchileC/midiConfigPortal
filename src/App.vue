<template>
  <div class="app-container">
    <BrowserWarningModal
      v-if="showWarning"
      :message="warningMessage"
      @dismiss="dismissWarning"
    />

    <HeaderBar
      :can-undo="canUndo()"
      :can-redo="canRedo()"
      :current-mode="currentMode"
      @undo="undo"
      @redo="redo"
      @toggle-mode="toggleMode"
      @export="exportToJSON"
      @import-file="handleImportFile"
      @open-presets="openPresetLibrary"
    />

    <div class="main-container">
      <div class="canvas-section">
        <GridCanvas
          :placed-items="placedItems"
          :selected-component="selectedComponent"
          :selected-items="selectedIds"
          :current-mode="currentMode"
          @component-click="componentClick"
          @drop="handleDrop"
          @update="handleUpdate"
          @selection-set="selectionSetWrapper"
          @selection-toggle="handleSelectionToggle"
          @selection-clear="handleSelectionClear"
        />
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
        v-model:active-tab="activeTab"
        :current-mode="currentMode"
        :selected-component="selectedComponent"
        :used-ccs-counts="usedCCsCounts"
        :groups="groupsList()"
        :show-delete-group-modal="showDeleteGroupModal"
        :modal-group-name="modalGroupName"
        :is-group-open="isGroupOpen"
        :toggle-group-panel="toggleGroupPanel"
        :is-group-locked="isGroupLocked"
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
      @cancel="
        () => {
          showDeleteSelectedModal = false;
        }
      "
      @close="
        () => {
          showDeleteSelectedModal = false;
        }
      "
    />

    <PresetLibraryModal
      v-if="showPresetLibrary"
      @load="handleLoadPreset"
      @close="closePresetLibrary"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from "vue";
import GridCanvas from "./components/layout/GridCanvas.vue";
import GroupPickerModal from "./components/modals/GroupPickerModal.vue";
import ConfirmModal from "./components/modals/ConfirmModal.vue";
import BrowserWarningModal from "./components/modals/BrowserWarningModal.vue";
import PresetLibraryModal from "./components/modals/PresetLibraryModal.vue";
import HeaderBar from "./components/layout/HeaderBar.vue";
import SelectionActionBar from "./components/layout/SelectionActionBar.vue";
import Sidebar from "./components/layout/SidebarMenu.vue";
import { useMidi } from "./composables/useMidi.js";
import { usePlacement } from "./composables/usePlacement.js";
import { usePersistence } from "./composables/usePersistence.js";
import { usePresets } from "./composables/usePresets";
import { useAppKeybinds } from "./composables/useAppKeybinds";
import { useMode } from "./composables/useMode";
import { useCanvasEvents } from "./composables/useCanvasEvents";
import { useGroupManagement } from "./composables/useGroupManagement";
import { useModalOrchestration } from "./composables/useModalOrchestration";
import { useBrowserCompatibility } from "./composables/useBrowserCompatibility";

const { initializeMidi } = useMidi();

const { showWarning, warningMessage, detectBrowser, dismissWarning } =
  useBrowserCompatibility();

onMounted(() => {
  detectBrowser();
});

const selectedComponent = ref<any>(null);
const selectedIds = ref<any[]>([]);
const activeTab = ref("components");

watch(selectedComponent, (nv: any) => {
  if (!nv && activeTab.value === "config") {
    activeTab.value = "components";
  }
});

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
  createComponent,
  getNextAvailableCC,
  getDefaultConfig,
  groupsList,
  getGroupMemberIds,
  toggleLockGroup,
  isGroupLocked,
  duplicateGroup,
  confirmDeleteGroup,
  setRecordHistory,
} = usePlacement();

const { validateConfig, exportToJSON, importFromFile, restoreFromAutosave } =
  usePersistence(placedItems, nextId, computeUsedCCs, saveToHistory);

const { loadPreset } = usePresets(
  placedItems,
  nextId,
  computeUsedCCs,
  saveToHistory
);

initializeMidi();

useAppKeybinds(undo, redo);

const { currentMode, toggleMode } = useMode({
  setRecordHistory,
  saveToHistory,
});

const {
  handleComponentClick,
  handleSelectionSet,
  handleSelectionToggle,
  handleSelectionClear,
} = useCanvasEvents({ placedItems, selectedComponent, selectedIds });

const groupManagement = useGroupManagement({
  placedItems,
  getGroupMemberIds,
  confirmDeleteGroup,
});

const promptDeleteGroup = groupManagement.promptDeleteGroup;
const cancelDeleteGroup = groupManagement.cancelDeleteGroup;
const handleConfirmDeleteGroup = groupManagement.handleConfirmDeleteGroup;

const modalOrch = useModalOrchestration({
  placedItems,
  selectedIds,
  selectedComponent,
  saveToHistory,
  computeUsedCCs,
});

const openGroupPickerForSelected = modalOrch.openGroupPickerForSelected;

const showDeleteGroupModal = groupManagement.showDeleteGroupModal;
const modalGroupName = groupManagement.modalGroupName;
const isGroupOpen = groupManagement.isGroupOpen;
const toggleGroupPanel = groupManagement.toggleGroupPanel;

const showGroupPicker = modalOrch.showGroupPicker;
const showDeleteSelectedModal = modalOrch.showDeleteSelectedModal;

const showPresetLibrary = ref(false);

const openPresetLibrary = () => {
  showPresetLibrary.value = true;
};

const closePresetLibrary = () => {
  showPresetLibrary.value = false;
};

const handleLoadPreset = (presetId: string) => {
  const result = loadPreset(presetId);
  if (!result.ok) {
    if (result.errors) {
      alert(
        "Erreur lors du chargement du preset:\n" + result.errors.join("\n")
      );
    } else {
      alert("Impossible de charger le preset");
    }
  } else {
    selectedComponent.value = null;
    console.log("Preset chargé:", presetId);
  }
};

const handleImportFile = async (event: any) => {
  const file = event?.target?.files ? event.target.files[0] : null;
  if (!file) return;
  const res = await importFromFile(file);
  if (!res.ok) {
    if (res.errors) alert("Fichier invalide:\n" + res.errors.join("\n"));
    else
      alert(
        "Erreur lors de l'import: " +
          ((res as any).reason || JSON.stringify((res as any).error))
      );
  } else {
    selectedComponent.value = null;
    console.log("Import réussi");
  }
  try {
    if (event.target) event.target.value = "";
  } catch (e) {}
};

const handleRestoreAutosave = () => {
  const res = restoreFromAutosave();
  if (!res.ok) {
    if (res.reason === "no-autosave")
      return alert("Aucune session sauvegardée trouvée.");
    if (res.errors)
      return alert("Session corrompue:\n" + res.errors.join("\n"));
    return alert("Impossible de restaurer la session.");
  }
  alert("Session restaurée");
};

watch(
  placedItems,
  () => {
    computeUsedCCs();
    saveAutosave();
    hasSavedSession.value = !!localStorage.getItem(
      "midi-config-portal:autosave"
    );
  },
  { deep: true }
);

const handleDragStart = (type: string) => {
  console.log("Drag started:", type);
};

const handleKeyboardPlace = (type: string) => {
  const x = 50;
  const y = 50;
  const newItem = createComponent(type, x, y);
  placedItems.value.push(newItem);
  saveToHistory();
  console.log("Item placed by keyboard:", newItem);
};

const isSelectionLocked = () => {
  return selectedIds.value.some((id: any) => {
    const it = placedItems.value.find((p: any) => p.config.id === id);
    return !!(it && it.config && it.config.locked);
  });
};

const handleDrop = (payload: { type: string; x: number; y: number }) => {
  if (!payload || !payload.type) return;
  const { type, x, y } = payload;
  const newItem = createComponent(type, x, y);
  placedItems.value.push(newItem);
  selectedComponent.value = newItem;
  if (currentMode.value === "edit") activeTab.value = "config";
  saveToHistory();
  console.log("Dropped item:", newItem);
};

const componentClick = (component: any) => {
  handleComponentClick(component);
  if (currentMode.value === "edit") activeTab.value = "config";
};

const selectionSetWrapper = (ids: any[]) => {
  handleSelectionSet(ids);
  if (currentMode.value === "edit" && Array.isArray(ids) && ids.length === 1) {
    activeTab.value = "config";
  }
};

const selectGroupMembers = (groupName: string) => {
  groupManagement.selectGroupMembers(
    groupName,
    selectedIds,
    selectedComponent,
    activeTab
  );
};

const handleUpdate = (updatedComponent: any) => {
  if (updatedComponent) {
    const index = placedItems.value.findIndex(
      (item: any) => item.config.id === updatedComponent.config.id
    );
    if (index !== -1) {
      placedItems.value[index] = updatedComponent;
      selectedComponent.value = updatedComponent;
    }
  }
  saveToHistory();
};

const handleDuplicate = () => {
  if (selectedComponent.value) {
    const duplicate = createComponent(
      selectedComponent.value.type,
      selectedComponent.value.x + 30,
      selectedComponent.value.y + 30
    );
    Object.assign(duplicate.config, selectedComponent.value.config);
    duplicate.config.id = nextId.value++;
    (duplicate.config as any).label = `${(duplicate.config as any).label}_copy`;
    placedItems.value.push(duplicate);
    selectedComponent.value = duplicate;
    saveToHistory();
  }
};

const handleDelete = () => {
  if (selectedComponent.value) {
    const index = placedItems.value.findIndex(
      (item: any) => item.config.id === selectedComponent.value.config.id
    );
    if (index !== -1) {
      placedItems.value.splice(index, 1);
      selectedComponent.value = null;
      saveToHistory();
      activeTab.value = "components";
    }
  }
};

const handleClose = () => {
  selectedComponent.value = null;
  activeTab.value = "components";
};

const onGroupAction = modalOrch.onGroupAction;
const onToggleLockAction = modalOrch.onToggleLockAction;
const onDeleteAction = modalOrch.onDeleteAction;
const assignGroupToSelected = modalOrch.assignGroupToSelected;
const groupPickerSelected = modalOrch.groupPickerSelected;
const handleGroupPickerClose = modalOrch.handleGroupPickerClose;
const deleteSelectedConfirmed = modalOrch.deleteSelectedConfirmed;
</script>
