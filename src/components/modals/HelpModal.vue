<template>
  <ModalDialog aria-label="Shortcuts and MIDI Guide" @close="$emit('close')">
    <template #header>
      <h3>Shortcuts &amp; MIDI Guide</h3>
    </template>

    <div class="help-content">
      <section class="help-section">
        <h4>Canvas &amp; Editing Shortcuts</h4>
        <dl class="shortcut-list">
          <div class="shortcut-row">
            <dt><kbd>Ctrl</kbd> + <kbd>Z</kbd></dt>
            <dd>Undo last change</dd>
          </div>
          <div class="shortcut-row">
            <dt><kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd></dt>
            <dd>Redo change (also <kbd>Ctrl</kbd> + <kbd>Y</kbd>)</dd>
          </div>
          <div class="shortcut-row">
            <dt><kbd>Space</kbd> + Drag</dt>
            <dd>Pan the canvas view</dd>
          </div>
          <div class="shortcut-row">
            <dt><kbd>Ctrl</kbd> + Click / Drag</dt>
            <dd>Multi-select or lasso components</dd>
          </div>
          <div class="shortcut-row">
            <dt><kbd>Arrow Keys</kbd></dt>
            <dd>Nudge selected component by one grid cell</dd>
          </div>
          <div class="shortcut-row">
            <dt><kbd>Delete</kbd> / <kbd>Backspace</kbd></dt>
            <dd>Delete selected component(s)</dd>
          </div>
          <div class="shortcut-row">
            <dt><kbd>[</kbd> / <kbd>]</kbd></dt>
            <dd>Cycle focus between placed controls on the canvas</dd>
          </div>
          <div class="shortcut-row">
            <dt><kbd>?</kbd></dt>
            <dd>Open or close this guide</dd>
          </div>
        </dl>
      </section>

      <section class="help-section">
        <h4>Touch &amp; iPad Gestures</h4>
        <ul class="help-bullets">
          <li><strong>Two-finger pinch / drag:</strong> Zoom and pan the rack.</li>
          <li><strong>One-finger drag on empty grid:</strong> Pan in Edit mode.</li>
          <li>
            <strong>Live (Run) mode:</strong> Drag faders &amp; knobs directly
            to send MIDI CC messages.
          </li>
        </ul>
      </section>

      <section class="help-section">
        <h4>Web MIDI Setup</h4>
        <p class="help-note">
          Connect a USB-MIDI synthesizer, grant browser MIDI permission, then
          select your device under <strong>In / Out</strong> in the top bar.
          Each control sends MIDI Control Change (CC 0–127) or Program Change
          (PC) on the selected MIDI channel (1–16).
        </p>
      </section>
    </div>

    <template #footer>
      <button type="button" class="btn btn--primary" @click="$emit('close')">
        Got it
      </button>
    </template>
  </ModalDialog>
</template>

<script setup lang="ts">
import ModalDialog from "./ModalDialog.vue";

defineEmits<{
  close: [];
}>();
</script>

<style scoped>
.help-content {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.help-section h4 {
  margin: 0 0 8px 0;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-primary);
}

.shortcut-list {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.shortcut-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 5px 8px;
  border-radius: var(--border-radius-md);
  background: var(--bg-recessed);
  border: 1px solid var(--border-light);
}

.shortcut-row dt {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-primary);
  white-space: nowrap;
}

.shortcut-row dd {
  margin: 0;
  font-size: 12px;
  color: var(--text-secondary);
  text-align: right;
}

kbd {
  display: inline-block;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-medium);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 11px;
}

.help-bullets {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
  color: var(--text-secondary);
}

.help-bullets strong {
  color: var(--text-primary);
}

.help-note {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--text-secondary);
}
</style>
