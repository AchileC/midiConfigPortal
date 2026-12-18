<template>
  <div
    v-if="currentMode === 'edit' && mobileOpen"
    class="sidebar-backdrop"
    aria-hidden="true"
    @click="$emit('close-mobile')"
  ></div>

  <aside
    v-show="currentMode === 'edit'"
    :class="['menu-section', { 'menu-section--open': mobileOpen }]"
    aria-label="MIDI Component Tools"
  >
    <div class="drawer-mobile-header">
      <span class="drawer-mobile-header__title">Studio Rack Tools</span>
      <button
        type="button"
        class="btn btn--surface drawer-mobile-header__close"
        aria-label="Close tools panel"
        @click="$emit('close-mobile')"
      >
        <svg-icon type="mdi" :path="mdiClose" :size="16" />
      </button>
    </div>

    <div class="sidebar-tabs sidebar-tabs--with-toolbar">
      <div class="tabs-header" role="tablist" aria-label="Sidebar tabs">
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'components'"
          :class="['tab', { 'tab--active': activeTab === 'components' }]"
          @click="setActiveTab('components')"
        >
          Components
        </button>

        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'groups'"
          :class="[
            'tab',
            {
              'tab--active': activeTab === 'groups',
              'tab--disabled': groups.length === 0,
            },
          ]"
          :disabled="groups.length === 0"
          :title="groups.length === 0 ? 'No groups defined' : 'Groups'"
          @click="groups.length && setActiveTab('groups')"
        >
          Groups
        </button>

        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'config'"
          :class="[
            'tab',
            {
              'tab--active': activeTab === 'config',
              'tab--disabled': !selectedComponent,
            },
          ]"
          :disabled="!selectedComponent"
          :title="
            !selectedComponent
              ? 'Select a component to configure'
              : 'Configuration'
          "
          @click="selectedComponent && setActiveTab('config')"
        >
          Config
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
            <h2>Groups</h2>
            <div v-if="groups.length === 0" class="empty-config">
              No groups defined yet. Multi-select items with Ctrl+Click to group
              them.
            </div>
            <ul class="groups-list">
              <li v-for="g in groups" :key="g.name" class="groups-list__item">
                <div
                  class="groups-list__header"
                  role="button"
                  :aria-expanded="isGroupOpen(g.name)"
                  tabindex="0"
                  @click="toggleGroupPanel(g.name)"
                  @keydown.enter.prevent="toggleGroupPanel(g.name)"
                  @keydown.space.prevent="toggleGroupPanel(g.name)"
                >
                  <div class="groups-list__info">
                    <strong class="groups-list__name">{{ g.name }}</strong>
                    <span class="groups-list__count">({{ g.count }})</span>
                  </div>
                  <svg-icon
                    type="mdi"
                    :path="
                      isGroupOpen(g.name) ? mdiChevronDown : mdiChevronRight
                    "
                    :size="18"
                    class="groups-list__chev"
                    aria-hidden="true"
                  />
                </div>

                <div
                  class="groups-list__panel"
                  :class="{ 'is-open': isGroupOpen(g.name) }"
                >
                  <div class="groups-list__actions">
                    <button
                      type="button"
                      class="btn btn--surface"
                      title="Select all items from this group"
                      @click="$emit('select-group-members', g.name)"
                    >
                      Select
                    </button>
                    <button
                      type="button"
                      class="btn btn--surface"
                      @click="$emit('toggle-lock-group', g.name)"
                    >
                      {{ isGroupLocked(g.name) ? "Unlock" : "Lock" }}
                    </button>

                    <button
                      type="button"
                      class="btn btn--duplicate"
                      @click="$emit('duplicate-group', g.name)"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      class="btn btn--danger"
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
              <p class="delete-group-hint">
                Choose whether to also delete the group items or only remove the
                group label.
              </p>
            </div>
            <template #footer>
              <button
                type="button"
                class="btn btn--danger"
                @click="$emit('confirm-delete-group', true)"
              >
                Delete group &amp; items
              </button>
              <button
                type="button"
                class="btn btn--surface"
                @click="$emit('confirm-delete-group', false)"
              >
                Keep items
              </button>
              <button
                type="button"
                class="btn btn--surface"
                @click="$emit('cancel-delete-group')"
              >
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
            Select a component on the canvas to edit its MIDI settings.
          </div>
        </div>
      </div>
    </div>

    <!-- Always pinned across all sidebar tabs -->
    <CanvasToolbar
      :can-undo="canUndo"
      :can-redo="canRedo"
      :has-items="hasItems"
      :zoom-level="zoomLevel ?? 1"
      @undo="$emit('undo')"
      @redo="$emit('redo')"
      @clear-all="$emit('clear-all')"
      @zoom-in="$emit('zoom-in')"
      @zoom-out="$emit('zoom-out')"
      @reset-view="$emit('reset-view')"
    />
  </aside>
</template>

<script setup lang="ts">
defineOptions({ name: "MidiSidebar" });
import { computed, onMounted, onUnmounted } from "vue";
import { mdiClose, mdiChevronDown, mdiChevronRight } from "@mdi/js";
import ComponentPalette from "@/components/layout/ComponentPalette.vue";
import ComponentConfig from "@/components/config/ComponentConfig.vue";
import ModalDialog from "@/components/modals/ModalDialog.vue";
import CanvasToolbar from "@/components/layout/CanvasToolbar.vue";

type Group = { name: string; count: number };
const props = defineProps<{
  activeTab?: string;
  currentMode?: string;
  mobileOpen?: boolean;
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
  hasItems?: boolean;
}>();

const emit = defineEmits([
  "update:active-tab",
  "close-mobile",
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

function onKeydown(e: KeyboardEvent) {
  if (props.mobileOpen && e.key === "Escape") {
    emit("close-mobile");
  }
}

onMounted(() => window.addEventListener("keydown", onKeydown));
onUnmounted(() => window.removeEventListener("keydown", onKeydown));
</script>

<style scoped>
.sidebar-tabs--with-toolbar {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.tabs-content {
  flex: 1;
  overflow-y: auto;
  padding-right: 2px;
}

.drawer-mobile-header {
  display: none;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-light);
}

.drawer-mobile-header__title {
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-primary);
}

.drawer-mobile-header__close {
  padding: 6px 8px;
}

.delete-group-hint {
  margin-top: 8px;
  color: var(--text-secondary);
  font-size: 13px;
}

.groups-list__actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin: 6px 0 2px;
}

.groups-list__actions .btn {
  width: 100%;
}

@media (max-width: 768px) {
  .drawer-mobile-header {
    display: flex;
  }
}
</style>
