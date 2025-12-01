<template>
  <div v-show="currentMode === 'edit'" class="menu-section">
    <div class="sidebar-tabs sidebar-tabs--with-toolbar">
      <div class="tabs-header" role="tablist" aria-label="Sidebar tabs">
        <button
          role="tab"
          :aria-selected="activeTab === 'components'"
          :class="['tab', { 'tab--active': activeTab === 'components' }]"
          @click="setActiveTab('components')"
        >
          MIDI Components
        </button>

        <button
          role="tab"
          :aria-selected="activeTab === 'groups'"
          :class="[
            'tab',
            {
              'tab--active': activeTab === 'groups',
              'tab--disabled': groups.length === 0,
            },
          ]"
          :title="groups.length === 0 ? 'No groups defined' : 'Groups'"
          @click="groups.length && setActiveTab('groups')"
        >
          Groups
        </button>

        <button
          role="tab"
          :aria-selected="activeTab === 'config'"
          :class="[
            'tab',
            {
              'tab--active': activeTab === 'config',
              'tab--disabled': !selectedComponent,
            },
          ]"
          :title="
            !selectedComponent
              ? 'Select a component to configure'
              : 'Configuration'
          "
          @click="selectedComponent && setActiveTab('config')"
        >
          Configuration
        </button>
      </div>

      <div class="tabs-content">
        <div v-show="activeTab === 'components'" class="tab-panel">
          <ComponentPalette
            @drag-start="$emit('drag-start', $event)"
            @keyboard-place="$emit('keyboard-place', $event)"
            @component-click="$emit('component-click', $event)"
          />
        </div>

        <div v-show="activeTab === 'groups'" class="tab-panel">
          <div class="group-manager">
            <h3>Groups</h3>
            <div v-if="groups.length === 0">No groups defined</div>
            <ul class="groups-list">
              <li v-for="g in groups" :key="g.name" class="groups-list__item">
                <div
                  class="groups-list__header"
                  role="button"
                  :aria-expanded="isGroupOpen(g.name)"
                  tabindex="0"
                  @click="toggleGroupPanel(g.name)"
                  @keydown.enter.prevent="toggleGroupPanel(g.name)"
                >
                  <div class="groups-list__info">
                    <strong class="groups-list__name">{{ g.name }}</strong>
                    <span class="groups-list__count">({{ g.count }})</span>
                  </div>
                  <div class="groups-list__chev">
                    {{ isGroupOpen(g.name) ? "▾" : "▸" }}
                  </div>
                </div>

                <div
                  class="groups-list__panel"
                  :class="{ 'is-open': isGroupOpen(g.name) }"
                >
                  <div class="groups-list__actions">
                    <button
                      class="btn btn--primary"
                      title="Select all items from this group"
                      @click="$emit('select-group-members', g.name)"
                    >
                      Select
                    </button>
                    <button
                      class="btn btn--primary"
                      @click="$emit('toggle-lock-group', g.name)"
                    >
                      {{ isGroupLocked(g.name) ? "Unlock" : "Lock" }}
                    </button>

                    <button
                      class="btn btn--duplicate"
                      @click="$emit('duplicate-group', g.name)"
                    >
                      Duplicate
                    </button>
                    <button
                      class="btn btn--delete"
                      @click="$emit('prompt-delete-group', g.name)"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            </ul>
          </div>

          <ModalDialog
            v-if="showDeleteGroupModal"
            :aria-label="`Delete group ${modalGroupName}`"
            @close="$emit('cancel-delete-group')"
          >
            <template #header>
              <h3>Delete Group</h3>
            </template>
            <div>
              <p>Delete group '{{ modalGroupName }}'?</p>
              <p style="margin-top: 8px; color: #666; font-size: 13px">
                Choose whether to also delete the group items or only the label.
              </p>
            </div>
            <template #footer>
              <button
                class="btn btn--danger"
                @click="$emit('confirm-delete-group', true)"
              >
                Delete group and its items
              </button>
              <button class="btn" @click="$emit('confirm-delete-group', false)">
                Delete group (keep items)
              </button>
              <button class="btn" @click="$emit('cancel-delete-group')">
                Cancel
              </button>
            </template>
          </ModalDialog>
        </div>

        <div v-show="activeTab === 'config'" class="tab-panel">
          <ComponentConfig
            v-if="selectedComponent"
            :selected-component="selectedComponent"
            :used-ccs-counts="usedCcsCounts"
            @update="$emit('update', $event)"
            @duplicate="$emit('duplicate')"
            @delete="$emit('delete')"
            @close="$emit('close')"
            @open-group-picker="$emit('open-group-picker')"
          />
          <div v-else class="empty-config">
            Select a component to display configuration.
          </div>
        </div>
      </div>
    </div>
    <CanvasToolbar
      v-if="activeTab === 'components'"
      :can-undo="canUndo"
      :can-redo="canRedo"
      :zoom-level="zoomLevel ?? 1"
      @undo="$emit('undo')"
      @redo="$emit('redo')"
      @clear-all="$emit('clear-all')"
      @zoom-in="$emit('zoom-in')"
      @zoom-out="$emit('zoom-out')"
      @reset-view="$emit('reset-view')"
    />
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: "MidiSidebar" });
import { computed } from "vue";
import ComponentPalette from "@/components/layout/ComponentPalette.vue";
import ComponentConfig from "@/components/config/ComponentConfig.vue";
import ModalDialog from "@/components/modals/ModalDialog.vue";
import CanvasToolbar from "@/components/layout/CanvasToolbar.vue";

type Group = { name: string; count: number };
const props = defineProps<{
  activeTab?: string;
  currentMode?: string;
  selectedComponent?: import("@/types/config").PlacedItem | null;
  usedCcsCounts?: Record<number, number> | Record<string, number>;
  groups?: Group[];
  showDeleteGroupModal?: boolean;
  modalGroupName?: string;
  isGroupOpen?: (name: string) => boolean;
  toggleGroupPanel?: (name: string) => void;
  isGroupLocked?: (name: string) => boolean;
  zoomLevel?: number;
  canUndo?: boolean;
  canRedo?: boolean;
}>();

const emit = defineEmits([
  "update:active-tab",
  "drag-start",
  "keyboard-place",
  "component-click",
  "select-group-members",
  "toggle-lock-group",
  "duplicate-group",
  "prompt-delete-group",
  "cancel-delete-group",
  "confirm-delete-group",
  "update",
  "duplicate",
  "delete",
  "close",
  "open-group-picker",
  "zoom-in",
  "zoom-out",
  "reset-view",
  "undo",
  "redo",
  "clear-all",
]);

const setActiveTab = (t: string) => emit("update:active-tab", t);

const usedCcsCounts = computed(() => props.usedCcsCounts || {});
const groups = computed(() => props.groups || []);

const isGroupOpen = (name: string) =>
  props.isGroupOpen ? props.isGroupOpen(name) : false;
const toggleGroupPanel = (name: string) =>
  props.toggleGroupPanel && props.toggleGroupPanel(name);
const isGroupLocked = (name: string) =>
  props.isGroupLocked ? props.isGroupLocked(name) : false;
</script>

<style scoped>
.menu-section {
  padding: 12px;
  display: flex;
  flex-direction: column;
  height: 100%;
}
.sidebar-tabs--with-toolbar {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.tabs-content {
  flex: 1;
  overflow-y: auto;
}
.tabs-header {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.tab {
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--bg-panel);
  border: 1px solid #eee;
}
.tab--active {
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.04);
}
.tab--disabled {
  opacity: 0.5;
  pointer-events: none;
}

.groups-list__actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin: 8px 0;
}
.groups-list__actions .btn {
  width: 100%;
  display: inline-flex;
  justify-content: center;
  align-items: center;
}
</style>
