<template>
  <div class="app-container">
    <BrowserWarningModal
      v-if="showWarning"
      :message="warningMessage"
      @dismiss="dismissWarning"
    />

    <HeaderBar
      :current-mode="currentMode"
      @toggle-mode="handleToggleMode"
      @toggle-midi-monitor="toggleMidiMonitor"
      @toggle-sidebar="mobileSidebarOpen = !mobileSidebarOpen"
      @export="handleExport"
      @import-file="handleImportFile"
      @open-presets="openPresetLibrary"
      @open-help="showHelpModal = true"
    />

    <div class="main-container">
      <main class="canvas-section">
        <GridCanvas
          ref="gridCanvasRef"
          :placed-items="placedItems"
          :selected-component="selectedComponent"
          :selected-items="selectedIds"
          :current-mode="currentMode"
          :pending-placement="pendingPlacement"
          :pending-group-placement="pendingGroupPlacement"
          :is-pan-mode="isPanMode"
          @component-click="componentClick"
          @drop="handleDrop"
          @update="handleUpdate"
          @selection-set="selectionSetWrapper"
          @selection-toggle="handleSelectionToggle"
          @selection-clear="handleSelectionClear"
          @place-pending="handlePendingPlacement"
          @cancel-pending="cancelPendingPlacement"
          @delete-selected="handleDeleteSelected"
          @zoom-change="zoomLevel = $event"
          @open-presets="openPresetLibrary"
          @quick-add="handleKeyboardPlace"
        />
        <SelectionActionBar
          v-if="currentMode === 'edit' && selectedIds.length > 1"
          :count="selectedIds.length"
          :locked="isSelectionLocked()"
          @group="onGroupAction"
          @toggle-lock="onToggleLockAction"
          @delete="onDeleteAction"
        />
      </main>

      <Sidebar
        v-model:active-tab="activeTab"
        :current-mode="currentMode"
        :mobile-open="mobileSidebarOpen"
        :selected-component="selectedComponent"
        :used-ccs-counts="usedCCsCounts"
        :groups="groupsList()"
        :show-delete-group-modal="showDeleteGroupModal"
        :modal-group-name="modalGroupName"
        :is-group-open="isGroupOpen"
        :toggle-group-panel="toggleGroupPanel"
        :is-group-locked="isGroupLocked"
        :zoom-level="zoomLevel"
        :can-undo="canUndo()"
        :can-redo="canRedo()"
        :has-items="placedItems.length > 0"
        @close-mobile="mobileSidebarOpen = false"
        @keyboard-place="handleKeyboardPlace"
        @component-click="handleKeyboardPlace"
        @select-group-members="selectGroupMembers"
        @toggle-lock-group="toggleLockGroup"
        @duplicate-group="handleDuplicateGroup"
        @prompt-delete-group="promptDeleteGroup"
        @cancel-delete-group="cancelDeleteGroup"
        @confirm-delete-group="handleConfirmDeleteGroup"
        @update="handleUpdate"
        @duplicate="handleDuplicate"
        @delete="handleDelete"
        @close="handleClose"
        @open-group-picker="openGroupPickerForSelected"
        @zoom-in="handleZoomIn"
        @zoom-out="handleZoomOut"
        @reset-view="handleResetView"
        @undo="undo"
        @redo="redo"
        @clear-all="promptClearAll"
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
      title="Delete selected items"
      :message="`Delete ${selectedIds.length} selected items?`"
      confirm-label="Delete"
      @confirm="deleteSelectedConfirmed"
      @cancel="showDeleteSelectedModal = false"
      @close="showDeleteSelectedModal = false"
    />

    <PresetLibraryModal
      v-if="showPresetLibrary"
      @load="handleLoadPreset"
      @close="closePresetLibrary"
    />

    <ConfirmModal
      v-if="showClearAllModal"
      title="Clear entire canvas"
      message="Do you really want to delete all items from the canvas?"
      confirm-label="Clear All"
      @confirm="confirmClearAll"
      @cancel="showClearAllModal = false"
      @close="showClearAllModal = false"
    />

    <FloatingMidiMonitor
      :is-visible="showMidiMonitor"
      @close="closeMidiMonitor"
    />

    <HelpModal v-if="showHelpModal" @close="showHelpModal = false" />

    <!-- Non-blocking studio toast notification -->
    <div
      v-if="toast"
      :class="['studio-toast', `studio-toast--${toast.type}`]"
      role="status"
      aria-live="polite"
    >
      <span class="studio-toast__msg">{{ toast.message }}</span>
      <button
        type="button"
        class="studio-toast__close"
        aria-label="Dismiss notification"
        @click="dismissToast"
      >
        <svg-icon type="mdi" :path="mdiClose" :size="15" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick } from "vue";
import { mdiClose } from "@mdi/js";
import type { ComponentType, PlacedItem } from "@/types/config";
import GridCanvas from "./components/layout/GridCanvas.vue";
import GroupPickerModal from "./components/modals/GroupPickerModal.vue";
import ConfirmModal from "./components/modals/ConfirmModal.vue";
import BrowserWarningModal from "./components/modals/BrowserWarningModal.vue";
import PresetLibraryModal from "./components/modals/PresetLibraryModal.vue";
import FloatingMidiMonitor from "./components/modals/FloatingMidiMonitor.vue";
import HelpModal from "./components/modals/HelpModal.vue";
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

const toast = ref<{
  message: string;
  type: "info" | "success" | "error";
} | null>(null);
let toastTimer: ReturnType<typeof setTimeout> | undefined;

function showToast(
  message: string,
  type: "info" | "success" | "error" = "info"
) {
  toast.value = { message, type };
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.value = null;
  }, 4200);
}

function dismissToast() {
  if (toastTimer) clearTimeout(toastTimer);
  toast.value = null;
}

onMounted(() => {
  detectBrowser();
});

onUnmounted(() => {
  if (toastTimer) clearTimeout(toastTimer);
});

const selectedComponent = ref<PlacedItem | null>(null);
const selectedIds = ref<number[]>([]);
const activeTab = ref("components");
const mobileSidebarOpen = ref(false);

watch(selectedComponent, (nv: PlacedItem | null) => {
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
  groupsList,
  getGroupMemberIds,
  toggleLockGroup,
  isGroupLocked,
  duplicateGroup,
  confirmDeleteGroup,
  setRecordHistory,
  clearAll,
} = usePlacement();

const { exportToJSON, importFromFile } = usePersistence(
  placedItems,
  nextId,
  computeUsedCCs,
  saveToHistory
);

const { loadPreset } = usePresets(
  placedItems,
  nextId,
  computeUsedCCs,
  saveToHistory
);

initializeMidi();

const showHelpModal = ref(false);
const { isPanMode } = useAppKeybinds(undo, redo, () => {
  showHelpModal.value = !showHelpModal.value;
});

const { currentMode, toggleMode } = useMode({
  setRecordHistory,
  saveToHistory,
});

const handleToggleMode = () => {
  toggleMode();
  if (currentMode.value === "run") {
    mobileSidebarOpen.value = false;
  }
};

const handleExport = () => {
  exportToJSON();
  showToast("Configuration exported as JSON.", "success");
};

const gridCanvasRef = ref<{
  getZoomLevel: () => number;
  zoomIn?: () => void;
  zoomOut?: () => void;
  resetView?: () => void;
  fitToContent?: () => void;
} | null>(null);
const zoomLevel = ref(1);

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
const showClearAllModal = ref(false);
const showMidiMonitor = ref(false);

const openPresetLibrary = () => {
  showPresetLibrary.value = true;
};

const closePresetLibrary = () => {
  showPresetLibrary.value = false;
};

const toggleMidiMonitor = () => {
  showMidiMonitor.value = !showMidiMonitor.value;
};

const closeMidiMonitor = () => {
  showMidiMonitor.value = false;
};

const promptClearAll = () => {
  showClearAllModal.value = true;
};

const confirmClearAll = () => {
  clearAll();
  selectedComponent.value = null;
  selectedIds.value = [];
  activeTab.value = "components";
  showClearAllModal.value = false;
  showToast("Canvas cleared. Press Ctrl+Z to undo.", "info");
};

const handleLoadPreset = async (presetId: string) => {
  const result = loadPreset(presetId);
  if (!result.ok) {
    if (result.errors) {
      showToast("Error loading preset: " + result.errors.join("; "), "error");
    } else {
      showToast("Unable to load preset.", "error");
    }
  } else {
    selectedComponent.value = null;
    selectedIds.value = [];
    mobileSidebarOpen.value = false;
    await nextTick();
    gridCanvasRef.value?.fitToContent?.();
    showToast("Preset loaded and fitted to view.", "success");
  }
};

const handleImportFile = async (event: Event) => {
  const input = event?.target as HTMLInputElement | null;
  const file = input?.files ? input.files[0] : null;
  if (!file) return;
  const res = await importFromFile(file);
  if (!res.ok) {
    if ((res as { errors?: string[] }).errors)
      showToast(
        "Invalid configuration file: " +
          (res as { errors?: string[] }).errors!.join("; "),
        "error"
      );
    else if ((res as { reason?: string }).reason)
      showToast("Import error: " + (res as { reason?: string }).reason, "error");
    else showToast("Could not import configuration file.", "error");
  } else {
    selectedComponent.value = null;
    selectedIds.value = [];
    await nextTick();
    gridCanvasRef.value?.fitToContent?.();
    showToast(`Imported "${file.name}".`, "success");
  }
  try {
    if (input) input.value = "";
  } catch (e) {}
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

const handleKeyboardPlace = (type: string) => {
  const newItem = createComponent(type as ComponentType, 0, 0);
  pendingPlacement.value = newItem;
  selectedComponent.value = null;
  mobileSidebarOpen.value = false;
};

const isSelectionLocked = () => {
  return selectedIds.value.some((id: number) => {
    const it = placedItems.value.find((p: PlacedItem) => p.config.id === id);
    return !!(it && it.config && it.config.locked);
  });
};

const handleDrop = (payload: { type: string; x: number; y: number }) => {
  if (!payload || !payload.type) return;
  const { type, x, y } = payload;
  const newItem = createComponent(type as ComponentType, x, y);

  if (checkCollision(newItem, x, y)) {
    showToast(
      "Cannot place component here: space is already occupied.",
      "error"
    );
    return;
  }

  placedItems.value.push(newItem);
  selectedComponent.value = newItem;
  if (currentMode.value === "edit") activeTab.value = "config";
  saveToHistory();
};

const componentClick = (component: PlacedItem | null) => {
  if (component) handleComponentClick(component);
  if (currentMode.value === "edit") activeTab.value = "config";
};

const selectionSetWrapper = (ids: number[]) => {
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

const handleUpdate = (updatedComponent: PlacedItem) => {
  if (updatedComponent) {
    const index = placedItems.value.findIndex(
      (item: PlacedItem) => item.config.id === updatedComponent.config.id
    );
    if (index !== -1) {
      placedItems.value[index] = updatedComponent;
      selectedComponent.value = updatedComponent;
    }
  }
  saveToHistory();
};

const pendingPlacement = ref<PlacedItem | null>(null);
const pendingGroupPlacement = ref<PlacedItem[]>([]);

const checkCollision = (
  item: PlacedItem,
  x: number,
  y: number,
  excludeItem?: PlacedItem
) => {
  const itemW = (item.config && item.config.widthCells) || 1;
  const itemH = (item.config && item.config.heightCells) || 1;
  const gridSize = 80;

  return placedItems.value.some((existing: PlacedItem) => {
    if (existing === excludeItem) return false;

    const existingW = (existing.config && existing.config.widthCells) || 1;
    const existingH = (existing.config && existing.config.heightCells) || 1;

    return !(
      x + itemW * gridSize <= existing.x ||
      x >= existing.x + existingW * gridSize ||
      y + itemH * gridSize <= existing.y ||
      y >= existing.y + existingH * gridSize
    );
  });
};

const handleDuplicate = () => {
  if (selectedComponent.value) {
    const duplicate = createComponent(selectedComponent.value.type, 0, 0);
    Object.assign(duplicate.config, selectedComponent.value.config);
    duplicate.config.id = nextId.value++;
    ((duplicate.config as Record<string, unknown>).name as string) = `${
      (duplicate.config as Record<string, unknown>).name || duplicate.type
    }_copy`;
    pendingPlacement.value = duplicate;
    selectedComponent.value = null;
  }
};

const handlePendingPlacement = (x: number, y: number) => {
  if (pendingPlacement.value) {
    if (checkCollision(pendingPlacement.value, x, y)) {
      showToast(
        "Cannot place component here: space is already occupied.",
        "error"
      );
      return;
    }

    pendingPlacement.value.x = x;
    pendingPlacement.value.y = y;
    placedItems.value.push(pendingPlacement.value);
    selectedComponent.value = pendingPlacement.value;
    pendingPlacement.value = null;
    saveToHistory();
  } else if (pendingGroupPlacement.value.length > 0) {
    let minX = Infinity,
      minY = Infinity;
    for (const item of pendingGroupPlacement.value) {
      if (item.x < minX) minX = item.x;
      if (item.y < minY) minY = item.y;
    }

    let hasCollision = false;
    for (const item of pendingGroupPlacement.value) {
      const newX = x + (item.x - minX);
      const newY = y + (item.y - minY);
      if (checkCollision(item, newX, newY)) {
        hasCollision = true;
        break;
      }
    }

    if (hasCollision) {
      showToast(
        "Cannot place group here: one or more cells are occupied.",
        "error"
      );
      return;
    }

    for (const item of pendingGroupPlacement.value) {
      item.x = x + (item.x - minX);
      item.y = y + (item.y - minY);
      placedItems.value.push(item);
    }
    pendingGroupPlacement.value = [];
    saveToHistory();
  }
};

const cancelPendingPlacement = () => {
  pendingPlacement.value = null;
  pendingGroupPlacement.value = [];
};

const handleDuplicateGroup = (groupName: string) => {
  const result = duplicateGroup(groupName);
  if (result && result.items && result.items.length > 0) {
    pendingGroupPlacement.value = result.items;
    selectedComponent.value = null;
    mobileSidebarOpen.value = false;
  }
};

const handleDelete = () => {
  if (selectedComponent.value) {
    if (selectedComponent.value.config?.locked) {
      showToast("Unlock this component before deleting it.", "info");
      return;
    }
    const index = placedItems.value.findIndex(
      (item: PlacedItem) =>
        item.config.id === selectedComponent.value!.config.id
    );
    if (index !== -1) {
      const name =
        selectedComponent.value.config?.name || selectedComponent.value.type;
      placedItems.value.splice(index, 1);
      selectedComponent.value = null;
      selectedIds.value = [];
      saveToHistory();
      activeTab.value = "components";
      showToast(`Deleted "${name}". Press Ctrl+Z to undo.`, "info");
    }
  }
};

const handleDeleteSelected = () => {
  if (selectedIds.value.length > 1) {
    onDeleteAction();
    return;
  }
  handleDelete();
};

const handleClose = () => {
  selectedComponent.value = null;
  activeTab.value = "components";
};

const onGroupAction = modalOrch.onGroupAction;
const onToggleLockAction = modalOrch.onToggleLockAction;
const onDeleteAction = modalOrch.onDeleteAction;
const groupPickerSelected = modalOrch.groupPickerSelected;
const handleGroupPickerClose = modalOrch.handleGroupPickerClose;
const deleteSelectedConfirmed = modalOrch.deleteSelectedConfirmed;

const handleZoomIn = () => {
  gridCanvasRef.value?.zoomIn?.();
};

const handleZoomOut = () => {
  gridCanvasRef.value?.zoomOut?.();
};

const handleResetView = () => {
  gridCanvasRef.value?.resetView?.();
};
</script>

<style scoped>
.studio-toast {
  position: fixed;
  top: 64px;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 12px;
  max-width: min(460px, calc(100vw - 24px));
  padding: 10px 14px;
  border-radius: var(--border-radius-lg);
  background: var(--bg-panel);
  border: 1px solid var(--border-medium);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 500;
  box-shadow: var(--shadow-lg);
  z-index: 10000;
}

.studio-toast--success {
  border-color: var(--color-success);
}

.studio-toast--error {
  border-color: var(--color-danger);
  background: var(--color-danger-surface);
}

.studio-toast__msg {
  flex: 1;
}

.studio-toast__close {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 2px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-sm);
}

.studio-toast__close:hover {
  color: var(--text-primary);
  background: var(--bg-hover);
}
</style>
