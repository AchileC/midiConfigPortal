<template>
  <div class="canvas-container">
    <canvas
      id="gridCanvas"
      ref="gridCanvas"
      :class="`mode-${currentMode}`"
      @click="handleCanvasClick"
      @drop="handleDrop"
      @dragover.prevent
      @wheel.prevent="handleWheel"
      @mousedown="handleMouseDown"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @contextmenu.prevent
    ></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useMidi } from '../composables/useMidi.js';

const props = defineProps({
  placedItems: { type: Array, default: () => [] },
  selectedComponent: { type: Object, default: null },
  currentMode: { type: String, default: 'edit' }
});

const emit = defineEmits(['componentClick', 'drop', 'update']);
const { midiState, sendControlChange } = useMidi();

// Canvas et contexte
const gridCanvas = ref(null);
let ctx = null;

// Configuration
const gridSize = 80; // Grille plus grosse (était 30)
let canvasWidth = 600;
let canvasHeight = 400;

// État du zoom et pan
let scale = 3;
let offsetX = 0;
let offsetY = 0;
let isPanning = false;
let panOccurred = false;
let lastMouseX = 0;
let lastMouseY = 0;

// État du drag des composants
let isDraggingComponent = false;
let draggedComponent = null;
let dragStartX = 0;
let dragStartY = 0;
let dragOffsetX = 0;
let dragOffsetY = 0;

// Configuration du design centralisée
const DESIGN = {
  colors: {
    background: '#ffffff',
    border: '#e1e5e9',
    borderActive: '#007bff',
    borderSelected: '#ff6b35',
    text: '#2c3e50',
    textSecondary: '#6c757d',
    shadow: 'rgba(0, 0, 0, 0.1)',
    shadowActive: 'rgba(0, 123, 255, 0.2)',
    primary: '#007bff',
    success: '#28a745',
    warning: '#ffc107',
    danger: '#dc3545',
    info: '#17a2b8',
    light: '#f8f9fa',
    dark: '#343a40'
  },
  sizes: {
    cornerRadius: 8, // Adapté à la grille plus grosse
    borderWidth: 1,
    shadowBlur: 6,
    shadowOffset: 3,
    textPadding: 6,
    iconSize: 16,
    knobSize: 8
  },
  typography: {
    label: { size: 12, weight: '600', family: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif' },
    value: { size: 10, weight: '500', family: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif' },
    small: { size: 9, weight: '400', family: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif' }
  }
};

// Utilitaires de dessin optimisés
const DrawUtils = {
  roundedRect(ctx, x, y, width, height, radius = DESIGN.sizes.cornerRadius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + width, y, x + width, y + height, radius);
    ctx.arcTo(x + width, y + height, x, y + height, radius);
    ctx.arcTo(x, y + height, x, y, radius);
    ctx.arcTo(x, y, x + width, y, radius);
    ctx.closePath();
  },

  applyShadow(ctx, selected = false) {
    const blur = selected ? DESIGN.sizes.shadowBlur * 2 : DESIGN.sizes.shadowBlur;
    const color = selected ? DESIGN.colors.shadowActive : DESIGN.colors.shadow;
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = DESIGN.sizes.shadowOffset;
  },

  clearShadow(ctx) {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  },

  setTextStyle(ctx, style = 'label') {
    const textStyle = DESIGN.typography[style];
    ctx.font = `${textStyle.weight} ${textStyle.size / scale}px ${textStyle.family}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
  },

  drawText(ctx, text, x, y, maxWidth = null, style = 'label') {
    this.setTextStyle(ctx, style);
    if (maxWidth && ctx.measureText(text).width > maxWidth) {
      let truncated = text;
      while (ctx.measureText(truncated + '...').width > maxWidth && truncated.length > 0) {
        truncated = truncated.slice(0, -1);
      }
      text = truncated + '...';
    }
    ctx.fillText(text, x, y);
  },

  createLinearGradient(ctx, x, y, width, height, color1, color2) {
    const gradient = ctx.createLinearGradient(x, y, x, y + height);
    gradient.addColorStop(0, color1);
    gradient.addColorStop(1, color2);
    return gradient;
  },

  adjustColor(color, amount) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * amount);
    const R = Math.max(0, Math.min(255, (num >> 16) + amt));
    const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) + amt));
    const B = Math.max(0, Math.min(255, (num & 0x0000FF) + amt));
    return '#' + ((R << 16) | (G << 8) | B).toString(16).padStart(6, '0');
  }
};

// Fonction commune pour dessiner le conteneur de base
function drawComponentBase(x, y, config, isSelected) {
  const margin = 4; // Adapté à la grille plus grosse
  const innerWidth = gridSize - (margin * 2);
  const innerHeight = gridSize - (margin * 2);
  
  // Ombre
  DrawUtils.applyShadow(ctx, isSelected);
  
  // Fond principal
  DrawUtils.roundedRect(ctx, x + margin, y + margin, innerWidth, innerHeight);
  ctx.fillStyle = DESIGN.colors.background;
  ctx.fill();
  
  DrawUtils.clearShadow(ctx);
  
  // Bordure de sélection
  ctx.strokeStyle = isSelected ? DESIGN.colors.borderSelected : DESIGN.colors.border;
  ctx.lineWidth = (isSelected ? 2 : 1) / scale;
  ctx.stroke();
  
  return { margin, innerWidth, innerHeight };
}

// Fonction commune pour obtenir les valeurs ajustées
function getAdjustedValue(config) {
  const minValue = parseInt(config.minValue) || 0;
  const maxValue = parseInt(config.maxValue) || 127;
  const currentValue = parseInt(config.currentValue) || 0;
  const offset = parseInt(config.offset) || 0;
  const adjustedValue = Math.max(minValue, Math.min(maxValue, currentValue + offset));
  const percentage = (adjustedValue - minValue) / (maxValue - minValue);
  return { minValue, maxValue, currentValue, offset, adjustedValue, percentage };
}

// Fonctions de dessin des composants optimisées
function drawSlider(x, y, config) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth, innerHeight } = drawComponentBase(x, y, config, isSelected);
  const { adjustedValue, percentage } = getAdjustedValue(config);
  
  // Zone de la piste
  const trackMargin = 10;
  const trackWidth = 12;
  const trackHeight = innerHeight - (trackMargin * 2);
  const trackX = x + margin + (innerWidth - trackWidth) / 2;
  const trackY = y + margin + trackMargin;
  
  // Piste de fond
  DrawUtils.roundedRect(ctx, trackX, trackY, trackWidth, trackHeight, 6);
  ctx.fillStyle = DESIGN.colors.light;
  ctx.fill();
  ctx.strokeStyle = DESIGN.colors.border;
  ctx.lineWidth = 1 / scale;
  ctx.stroke();
  
  // Piste de progression
  const progressHeight = trackHeight * percentage;
  const progressY = trackY + trackHeight - progressHeight;
  
  if (progressHeight > 0) {
    DrawUtils.roundedRect(ctx, trackX + 1, progressY, trackWidth - 2, progressHeight - 1, 5);
    const gradient = DrawUtils.createLinearGradient(
      ctx, trackX, progressY, 0, progressHeight,
      config.color || DESIGN.colors.primary,
      DrawUtils.adjustColor(config.color || DESIGN.colors.primary, -20)
    );
    ctx.fillStyle = gradient;
    ctx.fill();
  }
  
  // Curseur
  const knobSize = 16;
  const knobY = progressY - knobSize / 2;
  const knobX = trackX + (trackWidth - knobSize) / 2;
  
  DrawUtils.applyShadow(ctx);
  DrawUtils.roundedRect(ctx, knobX, knobY, knobSize, knobSize / 2, 3);
  ctx.fillStyle = DESIGN.colors.background;
  ctx.fill();
  ctx.strokeStyle = config.color || DESIGN.colors.primary;
  ctx.lineWidth = 2 / scale;
  ctx.stroke();
  DrawUtils.clearShadow(ctx);
  
  drawComponentLabels(x, y, config, adjustedValue, margin, innerWidth);
}

function drawRotary(x, y, config) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth } = drawComponentBase(x, y, config, isSelected);
  const { adjustedValue, percentage } = getAdjustedValue(config);
  
  const centerX = x + gridSize / 2;
  const centerY = y + gridSize / 2 + 3;
  const radius = 15;
  const trackWidth = 4;
  
  // Piste de fond
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = DESIGN.colors.light;
  ctx.lineWidth = trackWidth / scale;
  ctx.stroke();
  
  // Arc de progression
  const startAngle = -Math.PI * 0.75;
  const endAngle = startAngle + percentage * Math.PI * 1.5;
  
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, startAngle, endAngle);
  ctx.strokeStyle = config.color || DESIGN.colors.primary;
  ctx.lineWidth = trackWidth / scale;
  ctx.lineCap = 'round';
  ctx.stroke();
  
  // Indicateur de position
  const indicatorX = centerX + Math.cos(endAngle) * radius;
  const indicatorY = centerY + Math.sin(endAngle) * radius;
  
  DrawUtils.applyShadow(ctx);
  ctx.beginPath();
  ctx.arc(indicatorX, indicatorY, 4 / scale, 0, Math.PI * 2);
  ctx.fillStyle = config.color || DESIGN.colors.primary;
  ctx.fill();
  DrawUtils.clearShadow(ctx);
  
  // Centre du knob
  ctx.beginPath();
  ctx.arc(centerX, centerY, 6 / scale, 0, Math.PI * 2);
  ctx.fillStyle = DESIGN.colors.background;
  ctx.fill();
  ctx.strokeStyle = DESIGN.colors.border;
  ctx.lineWidth = 1 / scale;
  ctx.stroke();
  
  drawComponentLabels(x, y, config, adjustedValue, margin, innerWidth);
}

function drawDropdown(x, y, config) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth, innerHeight } = drawComponentBase(x, y, config, isSelected);
  
  // Zone de sélection
  const selectMargin = 8;
  const selectHeight = 16;
  const selectY = y + margin + innerHeight - selectHeight - selectMargin;
  
  DrawUtils.roundedRect(ctx, x + margin + selectMargin, selectY, innerWidth - (selectMargin * 2), selectHeight, 4);
  ctx.fillStyle = config.color || DESIGN.colors.light;
  ctx.fill();
  ctx.strokeStyle = DESIGN.colors.border;
  ctx.lineWidth = 1 / scale;
  ctx.stroke();
  
  // Flèche dropdown
  const arrowSize = 4;
  const arrowX = x + gridSize - margin - selectMargin - arrowSize;
  const arrowY = selectY + selectHeight / 2;
  
  ctx.fillStyle = DESIGN.colors.textSecondary;
  ctx.beginPath();
  ctx.moveTo(arrowX - arrowSize, arrowY - arrowSize / 2);
  ctx.lineTo(arrowX + arrowSize, arrowY - arrowSize / 2);
  ctx.lineTo(arrowX, arrowY + arrowSize / 2);
  ctx.closePath();
  ctx.fill();
  
  // Labels
  ctx.fillStyle = DESIGN.colors.text;
  DrawUtils.drawText(ctx, config.name || 'Dropdown', x + gridSize / 2, y + margin + 12, innerWidth - 8, 'label');
  
  const selectedText = config.items?.[config.selectedIndex] || 'Option';
  ctx.fillStyle = DESIGN.colors.textSecondary;
  DrawUtils.drawText(ctx, selectedText, x + gridSize / 2, selectY + selectHeight / 2, innerWidth - selectMargin * 3, 'small');
}

function drawButton(x, y, config) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const isPressed = config.isPressed || false;
  const pressOffset = isPressed ? 1 : 0;
  const margin = 4;
  const innerWidth = gridSize - (margin * 2);
  const innerHeight = gridSize - (margin * 2);
  
  // Ombre conditionnelle
  if (!isPressed) DrawUtils.applyShadow(ctx, isSelected);
  
  // Fond avec gradient
  const bgColor = config.color || DESIGN.colors.primary;
  DrawUtils.roundedRect(ctx, x + margin + pressOffset, y + margin + pressOffset, innerWidth, innerHeight);
  
  const gradient = DrawUtils.createLinearGradient(
    ctx, x + margin, y + margin, 0, innerHeight,
    isPressed ? DrawUtils.adjustColor(bgColor, -20) : bgColor,
    isPressed ? bgColor : DrawUtils.adjustColor(bgColor, -30)
  );
  ctx.fillStyle = gradient;
  ctx.fill();
  
  DrawUtils.clearShadow(ctx);
  
  // Bordures
  ctx.strokeStyle = DrawUtils.adjustColor(bgColor, -40);
  ctx.lineWidth = 1 / scale;
  ctx.stroke();
  
  if (isSelected) {
    ctx.strokeStyle = DESIGN.colors.borderSelected;
    ctx.lineWidth = 2 / scale;
    ctx.stroke();
  }
  
  // Texte
  ctx.fillStyle = 'white';
  DrawUtils.drawText(ctx, config.name || 'Button', x + gridSize / 2 + pressOffset, y + gridSize / 2 + pressOffset, innerWidth - 8, 'label');
}

function drawToggleButton(x, y, config) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth, innerHeight } = drawComponentBase(x, y, config, isSelected);
  const isToggled = config.isToggled || false;
  
  // Rail du toggle
  const railWidth = innerWidth - 16;
  const railHeight = 12;
  const railX = x + margin + 8;
  const railY = y + margin + innerHeight - railHeight - 12;
  
  DrawUtils.roundedRect(ctx, railX, railY, railWidth, railHeight, railHeight / 2);
  const railColor = isToggled ? (config.color || DESIGN.colors.success) : DESIGN.colors.border;
  ctx.fillStyle = railColor;
  ctx.fill();
  
  // Curseur
  const knobSize = railHeight + 3;
  const knobY = railY - 1.5;
  const knobX = isToggled ? railX + railWidth - knobSize + 1.5 : railX - 1.5;
  
  DrawUtils.applyShadow(ctx);
  ctx.beginPath();
  ctx.arc(knobX + knobSize / 2, knobY + knobSize / 2, knobSize / 2, 0, Math.PI * 2);
  ctx.fillStyle = DESIGN.colors.background;
  ctx.fill();
  ctx.strokeStyle = isToggled ? (config.color || DESIGN.colors.success) : DESIGN.colors.border;
  ctx.lineWidth = 1 / scale;
  ctx.stroke();
  DrawUtils.clearShadow(ctx);
  
  // Labels
  ctx.fillStyle = DESIGN.colors.text;
  DrawUtils.drawText(ctx, config.name || 'Toggle', x + gridSize / 2, y + margin + 12, innerWidth - 8, 'label');
  
  ctx.fillStyle = isToggled ? (config.color || DESIGN.colors.success) : DESIGN.colors.textSecondary;
  DrawUtils.drawText(ctx, isToggled ? 'ON' : 'OFF', x + gridSize / 2, y + gridSize - margin - 8, null, 'small');
}

function drawIncrementButton(x, y, config) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth, innerHeight } = drawComponentBase(x, y, config, isSelected);
  const { adjustedValue } = getAdjustedValue(config);
  
  // Séparateur central
  const centerX = x + gridSize / 2;
  ctx.strokeStyle = DESIGN.colors.border;
  ctx.lineWidth = 1 / scale;
  ctx.beginPath();
  ctx.moveTo(centerX, y + margin + 16);
  ctx.lineTo(centerX, y + gridSize - margin - 12);
  ctx.stroke();
  
  // Boutons
  const buttonWidth = (innerWidth - 12) / 2 - 2;
  const buttonHeight = 12;
  const buttonY = y + margin + 16;
  
  // Bouton moins
  const leftButtonX = x + margin + 6;
  DrawUtils.roundedRect(ctx, leftButtonX, buttonY, buttonWidth, buttonHeight, 3);
  ctx.fillStyle = config.color || DESIGN.colors.info;
  ctx.fill();
  
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 2 / scale;
  ctx.beginPath();
  ctx.moveTo(leftButtonX + buttonWidth / 2 - 4, buttonY + buttonHeight / 2);
  ctx.lineTo(leftButtonX + buttonWidth / 2 + 4, buttonY + buttonHeight / 2);
  ctx.stroke();
  
  // Bouton plus
  const rightButtonX = x + gridSize / 2 + 3;
  DrawUtils.roundedRect(ctx, rightButtonX, buttonY, buttonWidth, buttonHeight, 3);
  ctx.fillStyle = config.color || DESIGN.colors.info;
  ctx.fill();
  
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 2 / scale;
  ctx.beginPath();
  ctx.moveTo(rightButtonX + buttonWidth / 2 - 4, buttonY + buttonHeight / 2);
  ctx.lineTo(rightButtonX + buttonWidth / 2 + 4, buttonY + buttonHeight / 2);
  ctx.moveTo(rightButtonX + buttonWidth / 2, buttonY + buttonHeight / 2 - 4);
  ctx.lineTo(rightButtonX + buttonWidth / 2, buttonY + buttonHeight / 2 + 4);
  ctx.stroke();
  
  drawComponentLabels(x, y, config, adjustedValue, margin, innerWidth);
}

// Fonction commune pour dessiner les labels
function drawComponentLabels(x, y, config, value, margin, innerWidth) {
  ctx.fillStyle = DESIGN.colors.text;
  DrawUtils.drawText(ctx, config.name || 'Component', x + gridSize / 2, y + margin + 12, innerWidth - 8, 'label');
  
  ctx.fillStyle = DESIGN.colors.textSecondary;
  DrawUtils.drawText(ctx, `${value}`, x + gridSize / 2, y + gridSize - margin - 8, null, 'value');
}

// Fonction par défaut pour composants non implémentés
function drawDefaultComponent(x, y, config, type) {
  const isSelected = props.selectedComponent?.config?.id === config.id;
  const { margin, innerWidth, innerHeight } = drawComponentBase(x, y, config, isSelected);
  
  ctx.fillStyle = config.color || DESIGN.colors.light;
  ctx.fillRect(x + margin + 2, y + margin + 2, innerWidth - 4, innerHeight - 4);
  
  ctx.fillStyle = DESIGN.colors.text;
  DrawUtils.drawText(ctx, type.toUpperCase(), x + gridSize / 2, y + gridSize / 2, innerWidth - 8, 'label');
}

// Optimisation du rendu avec debounce
let animationId = null;
const debouncedDraw = () => {
  if (animationId) return;
  animationId = requestAnimationFrame(() => {
    drawGrid();
    animationId = null;
  });
};

// Fonctions utilitaires
function updateCanvasSize() {
  if (!gridCanvas.value) return;
  
  const container = gridCanvas.value.parentElement;
  canvasWidth = container.clientWidth;
  canvasHeight = container.clientHeight;
  
  gridCanvas.value.width = canvasWidth;
  gridCanvas.value.height = canvasHeight;
  
  debouncedDraw();
}

function drawGrid() {
  if (!ctx) return;
  
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(offsetX, offsetY);

  // Zone visible pour optimisation
  const visibleLeft = -offsetX;
  const visibleTop = -offsetY;
  const visibleRight = visibleLeft + canvasWidth / scale;
  const visibleBottom = visibleTop + canvasHeight / scale;

  // Grille
  ctx.strokeStyle = '#eee';
  ctx.lineWidth = 0.5 / scale;
  
  const startX = Math.floor(visibleLeft / gridSize) * gridSize;
  const endX = Math.ceil(visibleRight / gridSize) * gridSize;
  for (let x = startX; x <= endX; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, visibleTop);
    ctx.lineTo(x, visibleBottom);
    ctx.stroke();
  }

  const startY = Math.floor(visibleTop / gridSize) * gridSize;
  const endY = Math.ceil(visibleBottom / gridSize) * gridSize;
  for (let y = startY; y <= endY; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(visibleLeft, y);
    ctx.lineTo(visibleRight, y);
    ctx.stroke();
  }

  // Dessiner les composants
  props.placedItems.forEach(item => {
    if (item.x + gridSize >= visibleLeft && item.x <= visibleRight &&
        item.y + gridSize >= visibleTop && item.y <= visibleBottom) {
      drawComponent(item);
    }
  });

  // Composant en cours de déplacement
  if (isDraggingComponent && draggedComponent) {
    ctx.globalAlpha = 0.7;
    drawComponent(draggedComponent);
    ctx.globalAlpha = 1.0;
  }

  ctx.restore();
}

function drawComponent(item) {
  const { type, x, y, config } = item;
  
  const drawers = {
    slider: drawSlider,
    rotary: drawRotary,
    dropdown: drawDropdown,
    button: drawButton,
    toggle_button: drawToggleButton,
    increment_button: drawIncrementButton
  };
  
  const drawer = drawers[type] || ((x, y, config) => drawDefaultComponent(x, y, config, type));
  drawer(x, y, config);

  // Bordures spéciales selon le mode
  if (props.currentMode === 'edit') {
    if (props.selectedComponent?.config.id === config.id) {
      ctx.strokeStyle = DESIGN.colors.borderSelected;
      ctx.lineWidth = 3 / scale;
      ctx.strokeRect(x, y, gridSize, gridSize);
    }
    
    if (isDraggingComponent && draggedComponent?.config.id === config.id) {
      ctx.strokeStyle = DESIGN.colors.success;
      ctx.lineWidth = 2 / scale;
      ctx.setLineDash([5 / scale, 5 / scale]);
      ctx.strokeRect(x, y, gridSize, gridSize);
      ctx.setLineDash([]);
    }
  } else if (props.currentMode === 'run' && isInteractiveComponent(type)) {
    ctx.strokeStyle = '#28a74550';
    ctx.lineWidth = 1 / scale;
    ctx.strokeRect(x, y, gridSize, gridSize);
  }
}

function isInteractiveComponent(type) {
  return ['slider', 'rotary', 'dropdown', 'button', 'toggle_button', 'increment_button'].includes(type);
}

function isPointInComponent(x, y, item) {
  const margin = 2;
  return x >= item.x - margin && x <= item.x + gridSize + margin &&
         y >= item.y - margin && y <= item.y + gridSize + margin;
}

function getComponentAtPosition(worldX, worldY) {
  for (let i = props.placedItems.length - 1; i >= 0; i--) {
    if (isPointInComponent(worldX, worldY, props.placedItems[i])) {
      return props.placedItems[i];
    }
  }
  return null;
}

function screenToWorld(screenX, screenY) {
  return {
    x: (screenX / scale) - offsetX,
    y: (screenY / scale) - offsetY
  };
}

function snapToGrid(worldX, worldY) {
  return {
    x: Math.floor(worldX / gridSize) * gridSize,
    y: Math.floor(worldY / gridSize) * gridSize
  };
}

function handleCanvasClick(e) {
  if (isPanning || panOccurred || isDraggingComponent) return;
  
  const rect = gridCanvas.value.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;
  
  const world = screenToWorld(mouseX, mouseY);
  const clickedItem = getComponentAtPosition(world.x, world.y);
  
  if (clickedItem) {
    if (props.currentMode === 'run') {
      handleComponentInteraction(clickedItem, world.x, world.y);
    } else {
      emit('componentClick', clickedItem);
    }
  } else if (props.currentMode === 'edit') {
    emit('componentClick', null);
  }
  
  debouncedDraw();
}

function handleComponentInteraction(component, worldX, worldY) {
  const { config } = component;
  const relativeX = worldX - component.x;
  const relativeY = worldY - component.y;
  
  const interactions = {
    slider: () => {
      const sliderY = Math.max(2, Math.min(gridSize - 2, relativeY));
      const sliderPercentage = 1 - ((sliderY - 2) / (gridSize - 4));
      const { minValue, maxValue } = getAdjustedValue(config);
      config.currentValue = Math.round(minValue + sliderPercentage * (maxValue - minValue));
    },
    rotary: () => {
      const centerX = gridSize / 2;
      const centerY = gridSize / 2;
      let angle = Math.atan2(relativeY - centerY, relativeX - centerX) + Math.PI * 0.75;
      if (angle < 0) angle += Math.PI * 2;
      if (angle > Math.PI * 1.5) angle = Math.PI * 1.5;
      const rotaryPercentage = angle / (Math.PI * 1.5);
      const { minValue, maxValue } = getAdjustedValue(config);
      config.currentValue = Math.round(minValue + rotaryPercentage * (maxValue - minValue));
    },
    dropdown: () => {
      config.selectedIndex = (config.selectedIndex + 1) % config.items.length;
    },
    button: () => {
      config.isPressed = true;
      setTimeout(() => {
        config.isPressed = false;
        sendMidiMessage(component);
        debouncedDraw();
      }, 100);
    },
    toggle_button: () => {
      config.isToggled = !config.isToggled;
    },
    increment_button: () => {
      const increment = relativeX < gridSize / 2 ? -1 : 1;
      config.currentValue = Math.max(0, Math.min(127, (config.currentValue || 0) + increment));
    }
  };
  
  const interaction = interactions[component.type];
  if (interaction) {
    interaction();
    sendMidiMessage(component);
    emit('update');
    debouncedDraw();
  }
}

function sendMidiMessage(component) {
  if (!component || !midiState.selectedOutput) return;
  
  const { config } = component;
  let midiValue = 0;
  
  const midiCalculators = {
    slider: () => {
      const { minValue, maxValue, adjustedValue } = getAdjustedValue(config);
      return Math.round(((adjustedValue - minValue) / (maxValue - minValue)) * 127);
    },
    rotary: () => {
      const { minValue, maxValue, adjustedValue } = getAdjustedValue(config);
      return Math.round(((adjustedValue - minValue) / (maxValue - minValue)) * 127);
    },
    dropdown: () => Math.round((config.selectedIndex / (config.items.length - 1)) * 127),
    button: () => config.isPressed ? 127 : 0,
    toggle_button: () => config.isToggled ? (config.valueOn || 127) : (config.valueOff || 0),
    increment_button: () => {
      const { adjustedValue } = getAdjustedValue(config);
      return adjustedValue;
    }
  };
  
  const calculator = midiCalculators[component.type];
  if (calculator) {
    midiValue = calculator();
  } else {
    midiValue = config.currentValue || 0;
  }
  
  sendControlChange(config.ccNumber, midiValue);
  console.log(`MIDI: CC${config.ccNumber} = ${midiValue} (${component.type}, current: ${config.currentValue})`);
}

function handleDrop(e) {
  if (props.currentMode !== 'edit') {
    e.preventDefault();
    return;
  }
  
  e.preventDefault();
  const droppedType = e.dataTransfer.getData('text/plain');
  if (!droppedType || !gridCanvas.value) return;

  const rect = gridCanvas.value.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  const world = screenToWorld(mouseX, mouseY);
  const snapped = snapToGrid(world.x, world.y);

  emit('drop', { type: droppedType, x: snapped.x, y: snapped.y });
  debouncedDraw();
}

// Gestion du zoom optimisée
const handleWheel = (e) => {
  const rect = gridCanvas.value.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  let zoomCenterX, zoomCenterY;

  if (props.selectedComponent && props.currentMode === 'edit') {
    const componentCenterWorldX = props.selectedComponent.x + gridSize / 2;
    const componentCenterWorldY = props.selectedComponent.y + gridSize / 2;
    const componentCenterScreenX = (componentCenterWorldX + offsetX) * scale;
    const componentCenterScreenY = (componentCenterWorldY + offsetY) * scale;
    
    const distanceToComponent = Math.sqrt(
      Math.pow(mouseX - componentCenterScreenX, 2) + 
      Math.pow(mouseY - componentCenterScreenY, 2)
    );
    
    if (distanceToComponent < 100) {
      const world = screenToWorld(mouseX, mouseY);
      zoomCenterX = world.x;
      zoomCenterY = world.y;
    } else {
      zoomCenterX = componentCenterWorldX;
      zoomCenterY = componentCenterWorldY;
    }
  } else {
    const world = screenToWorld(mouseX, mouseY);
    zoomCenterX = world.x;
    zoomCenterY = world.y;
  }

  const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
  const newScale = Math.max(0.5, Math.min(3, scale * zoomFactor));

  if (newScale !== scale) {
    const scaleRatio = newScale / scale;
    offsetX = zoomCenterX - (zoomCenterX - offsetX) * scaleRatio;
    offsetY = zoomCenterY - (zoomCenterY - offsetY) * scaleRatio;
    scale = newScale;
    debouncedDraw();
  }
};

// Gestion des événements souris optimisée
let dragTimeout;

const handleMouseDown = (e) => {
  const rect = gridCanvas.value.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;
  const world = screenToWorld(mouseX, mouseY);
  
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  dragStartX = world.x;
  dragStartY = world.y;

  const clickedComponent = getComponentAtPosition(world.x, world.y);

  if (props.currentMode === 'run') {
    if (clickedComponent && ['slider', 'rotary'].includes(clickedComponent.type) && e.button === 0) {
      startComponentDrag(clickedComponent, world);
    } else if (e.button === 1 || e.button === 2) {
      startPanning();
    }
  } else if (clickedComponent && e.button === 0) {
    startComponentDrag(clickedComponent, world);
  } else if (e.button === 1 || e.button === 2) {
    startPanning();
  }
};

function startComponentDrag(component, world) {
  isDraggingComponent = true;
  draggedComponent = component;
  dragOffsetX = world.x - component.x;
  dragOffsetY = world.y - component.y;
  gridCanvas.value.style.cursor = 'grabbing';
  
  dragTimeout = setTimeout(() => {
    panOccurred = true;
  }, props.currentMode === 'run' ? 50 : 150);
}

function startPanning() {
  isPanning = true;
  panOccurred = false;
  gridCanvas.value.style.cursor = 'grabbing';
  
  dragTimeout = setTimeout(() => {
    panOccurred = true;
  }, 100);
}

const handleMouseMove = (e) => {
  if (isDraggingComponent && draggedComponent) {
    const rect = gridCanvas.value.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const world = screenToWorld(mouseX, mouseY);
    
    if (props.currentMode === 'run' && ['slider', 'rotary'].includes(draggedComponent.type)) {
      handleDragInteraction(draggedComponent, world);
    } else if (props.currentMode === 'edit') {
      const snapped = snapToGrid(world.x - dragOffsetX, world.y - dragOffsetY);
      draggedComponent.x = snapped.x;
      draggedComponent.y = snapped.y;
    }
    
    debouncedDraw();
    return;
  }
  
  if (isPanning) {
    const deltaX = e.clientX - lastMouseX;
    const deltaY = e.clientY - lastMouseY;

    offsetX += deltaX / scale;
    offsetY += deltaY / scale;

    lastMouseX = e.clientX;
    lastMouseY = e.clientY;

    debouncedDraw();
  }
};

function handleDragInteraction(component, world) {
  const relativeX = world.x - component.x;
  const relativeY = world.y - component.y;
  
  if (component.type === 'slider') {
    const sliderPercentage = Math.max(0, Math.min(1, 1 - ((relativeY - 2) / (gridSize - 4))));
    const { minValue, maxValue } = getAdjustedValue(component.config);
    const newValue = Math.round(minValue + sliderPercentage * (maxValue - minValue));
    
    if (newValue !== component.config.currentValue) {
      component.config.currentValue = newValue;
      sendMidiMessage(component);
      emit('update');
    }
  } else if (component.type === 'rotary') {
    const centerX = gridSize / 2;
    const centerY = gridSize / 2;
    const angle = Math.atan2(relativeY - centerY, relativeX - centerX);
    const normalizedAngle = Math.max(0, Math.min(1, (angle + Math.PI * 0.75) / (Math.PI * 1.5)));
    const { minValue, maxValue } = getAdjustedValue(component.config);
    const newValue = Math.round(minValue + normalizedAngle * (maxValue - minValue));
    
    if (newValue !== component.config.currentValue) {
      component.config.currentValue = newValue;
      sendMidiMessage(component);
      emit('update');
    }
  }
}

const handleMouseUp = () => {
  if (isDraggingComponent) {
    isDraggingComponent = false;
    if (draggedComponent && props.currentMode === 'edit') {
      emit('update');
    }
    draggedComponent = null;
    gridCanvas.value.style.cursor = 'grab';
    clearTimeout(dragTimeout);
    
    setTimeout(() => { panOccurred = false; }, 50);
    debouncedDraw();
    return;
  }
  
  if (isPanning) {
    isPanning = false;
    gridCanvas.value.style.cursor = 'grab';
    clearTimeout(dragTimeout);
    
    setTimeout(() => { panOccurred = false; }, 50);
  }
};

// Watchers et lifecycle
watch(() => props.placedItems, debouncedDraw, { deep: true });
watch(() => props.selectedComponent, debouncedDraw);
watch(() => props.currentMode, () => {
  nextTick(() => {
    updateCanvasSize();
  });
});

onMounted(() => {
  ctx = gridCanvas.value.getContext('2d');
  updateCanvasSize();
  window.addEventListener('resize', updateCanvasSize);
  
  offsetX = 50;
  offsetY = 50;
  debouncedDraw();
});

onUnmounted(() => {
  window.removeEventListener('resize', updateCanvasSize);
  if (animationId) {
    cancelAnimationFrame(animationId);
  }
});

defineExpose({
  resetView: () => {
    scale = 1;
    offsetX = 50;
    offsetY = 50;
    debouncedDraw();
  }
});
</script>