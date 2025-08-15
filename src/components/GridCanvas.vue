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
  placedItems: {
    type: Array,
    default: () => []
  },
  selectedComponent: {
    type: Object,
    default: null
  },
  currentMode: {
    type: String,
    default: 'edit'
  }
});

const emit = defineEmits(['componentClick', 'drop', 'update']);

const { midiState, sendControlChange } = useMidi();

const gridCanvas = ref(null);
let ctx = null;

// Configuration de la grille
const gridSize = 30;
let canvasWidth = 600;
let canvasHeight = 400;

// Variables pour le zoom et pan
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let isPanning = false;
let panOccurred = false;
let lastMouseX = 0;
let lastMouseY = 0;

// Variables pour le déplacement des composants
let isDraggingComponent = false;
let draggedComponent = null;
let dragStartX = 0;
let dragStartY = 0;
let dragOffsetX = 0;
let dragOffsetY = 0;

// Optimisation du rendu avec debounce
let animationId = null;
const debouncedDraw = () => {
  if (animationId) return;
  animationId = requestAnimationFrame(() => {
    drawGrid();
    animationId = null;
  });
};

// Mise à jour de la taille du canvas
function updateCanvasSize() {
  if (!gridCanvas.value) return;
  
  const container = gridCanvas.value.parentElement;
  canvasWidth = container.clientWidth;
  canvasHeight = container.clientHeight;
  
  gridCanvas.value.width = canvasWidth;
  gridCanvas.value.height = canvasHeight;
  
  debouncedDraw();
}

// Dessin de la grille
function drawGrid() {
  if (!ctx) return;
  
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(offsetX, offsetY);

  // Optimisation: ne dessiner que la zone visible
  const visibleLeft = -offsetX;
  const visibleTop = -offsetY;
  const visibleRight = visibleLeft + canvasWidth / scale;
  const visibleBottom = visibleTop + canvasHeight / scale;

  // Grille de base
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
    // Optimisation: ne dessiner que les éléments visibles
    if (item.x + gridSize >= visibleLeft && item.x <= visibleRight &&
        item.y + gridSize >= visibleTop && item.y <= visibleBottom) {
      drawComponent(item);
    }
  });

  // Dessiner le composant en cours de déplacement avec transparence
  if (isDraggingComponent && draggedComponent) {
    ctx.globalAlpha = 0.7;
    drawComponent(draggedComponent);
    ctx.globalAlpha = 1.0;
  }

  ctx.restore();
}

// Fonction principale de dessin des composants
function drawComponent(item) {
  const { type, x, y, config } = item;
  
  // Dessiner selon le type
  switch (type) {
    case 'slider':
      drawSlider(x, y, config);
      break;
    case 'rotary':
      drawRotary(x, y, config);
      break;
    case 'dropdown':
      drawDropdown(x, y, config);
      break;
    case 'button':
      drawButton(x, y, config);
      break;
    case 'toggle_button':
      drawToggleButton(x, y, config);
      break;
    case 'increment_button':
      drawIncrementButton(x, y, config);
      break;
    default:
      drawDefaultComponent(x, y, config, type);
  }

  // Bordure de sélection (seulement en mode Edit)
  if (props.currentMode === 'edit' && props.selectedComponent && props.selectedComponent.config.id === config.id) {
    ctx.strokeStyle = '#ff6b35';
    ctx.lineWidth = 3 / scale;
    ctx.strokeRect(x, y, gridSize, gridSize);
  }

  // Bordure de déplacement (seulement en mode Edit)
  if (props.currentMode === 'edit' && isDraggingComponent && draggedComponent && draggedComponent.config.id === config.id) {
    ctx.strokeStyle = '#28a745';
    ctx.lineWidth = 2 / scale;
    ctx.setLineDash([5 / scale, 5 / scale]);
    ctx.strokeRect(x, y, gridSize, gridSize);
    ctx.setLineDash([]);
  }

  // Indicateur de mode Run : bordure verte subtile sur tous les composants interactifs
  if (props.currentMode === 'run' && isInteractiveComponent(type)) {
    ctx.strokeStyle = '#28a74550'; // Vert avec transparence
    ctx.lineWidth = 1 / scale;
    ctx.strokeRect(x, y, gridSize, gridSize);
  }
}

// Vérifier si un composant est interactif
function isInteractiveComponent(type) {
  return ['slider', 'rotary', 'dropdown', 'button', 'toggle_button', 'increment_button'].includes(type);
}

// Fonctions de dessin optimisées pour chaque type
function drawSlider(x, y, config) {
  // Fond
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  // Barre de progression avec valeur ajustée par offset
  const minValue = config.minValue || 0;
  const maxValue = config.maxValue || 127;
  const currentValue = parseInt(config.currentValue) || 0;
  const offset = parseInt(config.offset) || 0;
  const adjustedValue = Math.max(minValue, Math.min(maxValue, currentValue + offset));
  const percentage = (adjustedValue - minValue) / (maxValue - minValue);
  ctx.fillStyle = config.color || '#007bff';
  const barHeight = (gridSize - 8) * percentage;
  ctx.fillRect(x + 4, y + gridSize - 4 - barHeight, gridSize - 8, barHeight);
  
  // Bordure
  ctx.strokeStyle = '#dee2e6';
  ctx.lineWidth = 1 / scale;
  ctx.strokeRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  // Texte
  ctx.fillStyle = '#343a40';
  ctx.font = `bold ${9 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.name || 'SLD', x + gridSize / 2, y + 10);
  
  ctx.font = `${7 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.fillText(`${adjustedValue}`, x + gridSize / 2, y + gridSize - 3);
}

function drawRotary(x, y, config) {
  const centerX = x + gridSize / 2;
  const centerY = y + gridSize / 2;
  const radius = (gridSize - 10) / 2;
  
  // Cercle de fond
  ctx.fillStyle = '#f8f9fa';
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Bordure du cercle
  ctx.strokeStyle = '#dee2e6';
  ctx.lineWidth = 1 / scale;
  ctx.stroke();
  
  // Arc de progression avec valeur ajustée par offset
  const minValue = config.minValue || 0;
  const maxValue = config.maxValue || 127;
  const currentValue = parseInt(config.currentValue) || 0;
  const offset = parseInt(config.offset) || 0;
  const adjustedValue = Math.max(minValue, Math.min(maxValue, currentValue + offset));
  const percentage = (adjustedValue - minValue) / (maxValue - minValue);
  const startAngle = -Math.PI * 0.75;
  const endAngle = startAngle + percentage * Math.PI * 1.5;
  
  ctx.strokeStyle = config.color || '#007bff';
  ctx.lineWidth = 3 / scale;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius - 2, startAngle, endAngle);
  ctx.stroke();
  
  // Indicateur de position
  ctx.fillStyle = config.color || '#007bff';
  ctx.beginPath();
  ctx.arc(
    centerX + Math.cos(endAngle) * (radius - 2),
    centerY + Math.sin(endAngle) * (radius - 2),
    2 / scale,
    0,
    Math.PI * 2
  );
  ctx.fill();
  
  // Texte
  ctx.fillStyle = '#343a40';
  ctx.font = `bold ${8 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.name || 'ROT', centerX, y + 8);
  
  ctx.font = `${7 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.fillText(`${adjustedValue}`, centerX, y + gridSize - 3);
}

function drawDropdown(x, y, config) {
  // Fond
  ctx.fillStyle = config.color || '#fff';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  // Bordure
  ctx.strokeStyle = '#ced4da';
  ctx.lineWidth = 1 / scale;
  ctx.strokeRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  // Flèche dropdown
  ctx.fillStyle = '#6c757d';
  const arrowSize = 3 / scale;
  const arrowX = x + gridSize - 8;
  const arrowY = y + gridSize / 2;
  
  ctx.beginPath();
  ctx.moveTo(arrowX - arrowSize, arrowY - arrowSize);
  ctx.lineTo(arrowX + arrowSize, arrowY - arrowSize);
  ctx.lineTo(arrowX, arrowY + arrowSize);
  ctx.closePath();
  ctx.fill();
  
  // Texte sélectionné
  ctx.fillStyle = '#495057';
  ctx.font = `${8 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.textAlign = 'left';
  const selectedText = config.items[config.selectedIndex] || 'Option';
  const maxChars = Math.floor((gridSize - 12) / (5 / scale));
  const displayText = selectedText.length > maxChars ? selectedText.substring(0, maxChars) + '...' : selectedText;
  ctx.fillText(displayText, x + 5, y + gridSize / 2 + 2);
  
  // Label
  ctx.fillStyle = '#6c757d';
  ctx.font = `bold ${7 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.name || 'DROP', x + gridSize / 2, y + 8);
}

function drawButton(x, y, config) {
  // Effet de profondeur
  if (!config.isPressed) {
    ctx.fillStyle = '#0056b3';
    ctx.fillRect(x + 3, y + 3, gridSize - 4, gridSize - 4);
  }
  
  // Fond principal
  ctx.fillStyle = config.isPressed ? '#0056b3' : (config.color || '#007bff');
  const offset = config.isPressed ? 1 : 0;
  ctx.fillRect(x + 2 + offset, y + 2 + offset, gridSize - 4, gridSize - 4);
  
  // Bordure
  ctx.strokeStyle = '#004085';
  ctx.lineWidth = 1 / scale;
  ctx.strokeRect(x + 2 + offset, y + 2 + offset, gridSize - 4, gridSize - 4);
  
  // Texte
  ctx.fillStyle = 'white';
  ctx.font = `bold ${9 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.name || 'BTN', x + gridSize / 2 + offset, y + gridSize / 2 + 2 + offset);
}

function drawToggleButton(x, y, config) {
  // Fond du rail
  const railWidth = gridSize - 8;
  const railHeight = (gridSize - 16);
  const railX = x + 4;
  const railY = y + 8;
  
  ctx.fillStyle = config.isToggled ? (config.color || '#28a745') : '#6c757d';
  ctx.fillRect(railX, railY, railWidth, railHeight);
  
  // Bordure du rail
  ctx.strokeStyle = config.isToggled ? '#1e7e34' : '#5a6268';
  ctx.lineWidth = 1 / scale;
  ctx.strokeRect(railX, railY, railWidth, railHeight);
  
  // Curseur
  const cursorWidth = railWidth * 0.45;
  const cursorX = config.isToggled ? railX + railWidth - cursorWidth - 2 : railX + 2;
  
  ctx.fillStyle = 'white';
  ctx.fillRect(cursorX, railY + 2, cursorWidth, railHeight - 4);
  
  // Label
  ctx.fillStyle = '#343a40';
  ctx.font = `bold ${8 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.name || 'TGL', x + gridSize / 2, y + 6);
  
  // État
  ctx.font = `${6 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.fillStyle = config.isToggled ? (config.color || '#28a745') : '#6c757d';
  ctx.fillText(config.isToggled ? 'ON' : 'OFF', x + gridSize / 2, y + gridSize - 2);
}

function drawIncrementButton(x, y, config) {
  // Fond
  ctx.fillStyle = config.color || '#17a2b8';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  // Séparateur central
  ctx.strokeStyle = '#138496';
  ctx.lineWidth = 1 / scale;
  ctx.beginPath();
  ctx.moveTo(x + gridSize / 2, y + 6);
  ctx.lineTo(x + gridSize / 2, y + gridSize - 6);
  ctx.stroke();
  
  // Bouton plus (droite)
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 2 / scale;
  const centerX = x + gridSize * 0.75;
  const centerY = y + gridSize * 0.3;
  
  ctx.beginPath();
  ctx.moveTo(centerX - 3, centerY);
  ctx.lineTo(centerX + 3, centerY);
  ctx.moveTo(centerX, centerY - 3);
  ctx.lineTo(centerX, centerY + 3);
  ctx.stroke();
  
  // Bouton moins (gauche)
  const minusX = x + gridSize * 0.25;
  ctx.beginPath();
  ctx.moveTo(minusX - 3, centerY);
  ctx.lineTo(minusX + 3, centerY);
  ctx.stroke();
  
  // Valeur au centre avec offset
  const adjustedValue = Math.max(0, Math.min(127, (config.currentValue || 0) + (config.offset || 0)));
  ctx.fillStyle = 'white';
  ctx.font = `bold ${9 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(`${adjustedValue}`, x + gridSize / 2, y + gridSize * 0.75);
  
  // Label en bas
  ctx.font = `${7 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.fillText(config.name || 'INC', x + gridSize / 2, y + gridSize - 2);
}

function drawDefaultComponent(x, y, config, type) {
  // Fond par défaut
  ctx.fillStyle = config.color || '#e9ecef';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  // Bordure
  ctx.strokeStyle = '#adb5bd';
  ctx.lineWidth = 1 / scale;
  ctx.strokeRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  // Texte
  ctx.fillStyle = '#495057';
  ctx.font = `bold ${8 / scale}px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(type.toUpperCase(), x + gridSize / 2, y + gridSize / 2);
}

// Fonctions d'interaction optimisées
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
      // En mode Run, interagir avec tous les composants
      handleComponentInteraction(clickedItem, world.x, world.y);
    } else {
      // En mode Edit, sélectionner le composant
      emit('componentClick', clickedItem);
    }
  } else {
    // Cliquer dans le vide désélectionne en mode Edit
    if (props.currentMode === 'edit') {
      emit('componentClick', null);
    }
  }
  
  debouncedDraw();
}

function handleComponentInteraction(component, worldX, worldY) {
  const { config } = component;
  const relativeX = worldX - component.x;
  const relativeY = worldY - component.y;
  
  switch (component.type) {
    case 'slider':
      // Calculer la valeur basée sur la position Y du clic
      const sliderY = Math.max(2, Math.min(gridSize - 2, relativeY));
      const sliderPercentage = 1 - ((sliderY - 2) / (gridSize - 4));
      const minValue = parseInt(config.minValue) || 0;
      const maxValue = parseInt(config.maxValue) || 127;
      config.currentValue = Math.round(minValue + sliderPercentage * (maxValue - minValue));
      sendMidiMessage(component);
      break;
      
    case 'rotary':
      const centerX = gridSize / 2;
      const centerY = gridSize / 2;
      let angle = Math.atan2(relativeY - centerY, relativeX - centerX);
      // Convertir l'angle pour qu'il commence à -135° et finisse à +135°
      angle = angle + Math.PI * 0.75; // Décaler de 135°
      if (angle < 0) angle += Math.PI * 2; // Normaliser
      if (angle > Math.PI * 1.5) angle = Math.PI * 1.5; // Limiter à 270°
      const rotaryPercentage = angle / (Math.PI * 1.5);
      const minValueRotary = parseInt(config.minValue) || 0;
      const maxValueRotary = parseInt(config.maxValue) || 127;
      config.currentValue = Math.round(minValueRotary + rotaryPercentage * (maxValueRotary - minValueRotary));
      sendMidiMessage(component);
      break;
      
    case 'dropdown':
      config.selectedIndex = (config.selectedIndex + 1) % config.items.length;
      sendMidiMessage(component);
      break;
      
    case 'button':
      config.isPressed = true;
      sendMidiMessage(component);
      // Auto-release après 100ms pour simuler un bouton momentané
      setTimeout(() => {
        config.isPressed = false;
        sendMidiMessage(component);
        debouncedDraw();
      }, 100);
      break;
      
    case 'toggle_button':
      config.isToggled = !config.isToggled;
      sendMidiMessage(component);
      break;
      
    case 'increment_button':
      if (relativeX < gridSize / 2) {
        config.currentValue = Math.max(0, (config.currentValue || 0) - 1);
      } else {
        config.currentValue = Math.min(127, (config.currentValue || 0) + 1);
      }
      sendMidiMessage(component);
      break;
  }
  
  emit('update');
  debouncedDraw();
}

function sendMidiMessage(component) {
  if (!component || !midiState.selectedOutput) return;
  
  const { config } = component;
  let midiValue = 0;
  
  switch (component.type) {
    case 'slider':
    case 'rotary':
      const minValue = parseInt(config.minValue) || 0;
      const maxValue = parseInt(config.maxValue) || 127;
      const currentValue = parseInt(config.currentValue) || 0;
      const offset = parseInt(config.offset) || 0;
      const adjustedValue = Math.max(minValue, Math.min(maxValue, currentValue + offset));
      midiValue = Math.round(((adjustedValue - minValue) / (maxValue - minValue)) * 127);
      break;
    case 'dropdown':
      midiValue = Math.round((config.selectedIndex / (config.items.length - 1)) * 127);
      break;
    case 'button':
      midiValue = config.isPressed ? 127 : 0;
      break;
    case 'toggle_button':
      midiValue = config.isToggled ? (config.valueOn || 127) : (config.valueOff || 0);
      break;
    case 'increment_button':
      const adjustedInc = Math.max(0, Math.min(127, (config.currentValue || 0) + (config.offset || 0)));
      midiValue = adjustedInc;
      break;
    default:
      midiValue = config.currentValue || 0;
  }
  
  sendControlChange(config.ccNumber, midiValue);
  console.log(`MIDI: CC${config.ccNumber} = ${midiValue} (${component.type}, current: ${config.currentValue})`);
}

function handleDrop(e) {
  // Le drop n'est autorisé qu'en mode Edit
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

// Gestion du zoom et pan optimisée
const handleWheel = (e) => {
  const rect = gridCanvas.value.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  let zoomCenterX, zoomCenterY;

  // Si un composant est sélectionné et qu'on est en mode Edit, zoomer sur ce composant
  if (props.selectedComponent && props.currentMode === 'edit') {
    // Centre du composant en coordonnées monde
    const componentCenterWorldX = props.selectedComponent.x + gridSize / 2;
    const componentCenterWorldY = props.selectedComponent.y + gridSize / 2;
    
    // Convertir le centre du composant en coordonnées écran
    const componentCenterScreenX = (componentCenterWorldX + offsetX) * scale;
    const componentCenterScreenY = (componentCenterWorldY + offsetY) * scale;
    
    // Calculer la distance entre la souris et le centre du composant (en pixels écran)
    const distanceToComponent = Math.sqrt(
      Math.pow(mouseX - componentCenterScreenX, 2) + 
      Math.pow(mouseY - componentCenterScreenY, 2)
    );
    
    // Si la souris est proche du composant (moins de 100 pixels), utiliser la souris
    // Sinon, zoomer sur le centre du composant
    if (distanceToComponent < 100) {
      // Utiliser la position de la souris comme centre de zoom
      const world = screenToWorld(mouseX, mouseY);
      zoomCenterX = world.x;
      zoomCenterY = world.y;
    } else {
      // Utiliser le centre du composant comme centre de zoom
      zoomCenterX = componentCenterWorldX;
      zoomCenterY = componentCenterWorldY;
    }
  } else {
    // Comportement normal : zoomer sur la position de la souris
    const world = screenToWorld(mouseX, mouseY);
    zoomCenterX = world.x;
    zoomCenterY = world.y;
  }

  const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
  const newScale = Math.max(0.5, Math.min(3, scale * zoomFactor));

  if (newScale !== scale) {
    // Calculer le nouvel offset pour garder le point de zoom centré
    const scaleRatio = newScale / scale;
    offsetX = zoomCenterX - (zoomCenterX - offsetX) * scaleRatio;
    offsetY = zoomCenterY - (zoomCenterY - offsetY) * scaleRatio;
    scale = newScale;
    debouncedDraw();
  }
};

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

  // En mode Run
  if (props.currentMode === 'run') {
    // Permettre le drag pour les sliders et rotary (pour changer leurs valeurs)
    if (clickedComponent && (clickedComponent.type === 'slider' || clickedComponent.type === 'rotary') && e.button === 0) {
      isDraggingComponent = true;
      draggedComponent = clickedComponent;
      dragOffsetX = world.x - clickedComponent.x;
      dragOffsetY = world.y - clickedComponent.y;
      gridCanvas.value.style.cursor = 'grabbing';
      
      dragTimeout = setTimeout(() => {
        panOccurred = true;
      }, 50); // Plus court pour une meilleure réactivité
    }
    // Pan avec bouton du milieu ou clic droit
    else if (e.button === 1 || e.button === 2) {
      isPanning = true;
      panOccurred = false;
      gridCanvas.value.style.cursor = 'grabbing';
      
      dragTimeout = setTimeout(() => {
        panOccurred = true;
      }, 100);
    }
    return;
  }

  // Mode Edit : comportement normal
  if (clickedComponent && e.button === 0) { // Clic gauche sur un composant
    isDraggingComponent = true;
    draggedComponent = clickedComponent;
    dragOffsetX = world.x - clickedComponent.x;
    dragOffsetY = world.y - clickedComponent.y;
    gridCanvas.value.style.cursor = 'grabbing';
    
    // Timeout pour distinguer clic et drag
    dragTimeout = setTimeout(() => {
      panOccurred = true;
    }, 150);
  } else if (e.button === 1 || e.button === 2) { // Bouton du milieu ou clic droit pour pan
    isPanning = true;
    panOccurred = false;
    gridCanvas.value.style.cursor = 'grabbing';
    
    dragTimeout = setTimeout(() => {
      panOccurred = true;
    }, 100);
  }
};

const handleMouseMove = (e) => {
  if (isDraggingComponent && draggedComponent) {
    const rect = gridCanvas.value.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const world = screenToWorld(mouseX, mouseY);
    
    if (props.currentMode === 'run') {
      // En mode Run, pour les sliders et rotary, changer leur valeur au lieu de les déplacer
      if (draggedComponent.type === 'slider' || draggedComponent.type === 'rotary') {
        const relativeX = world.x - draggedComponent.x;
        const relativeY = world.y - draggedComponent.y;
        
        if (draggedComponent.type === 'slider') {
          // Pour un slider, utiliser la position Y pour la valeur
          const sliderPercentage = Math.max(0, Math.min(1, 1 - ((relativeY - 2) / (gridSize - 4))));
          const newValue = Math.round(draggedComponent.config.minValue + sliderPercentage * (draggedComponent.config.maxValue - draggedComponent.config.minValue));
          
          if (newValue !== draggedComponent.config.currentValue) {
            draggedComponent.config.currentValue = newValue;
            sendMidiMessage(draggedComponent);
            emit('update'); // Notifier le changement
          }
        } else if (draggedComponent.type === 'rotary') {
          // Pour un rotary, utiliser l'angle basé sur la position de la souris
          const centerX = gridSize / 2;
          const centerY = gridSize / 2;
          const angle = Math.atan2(relativeY - centerY, relativeX - centerX);
          const normalizedAngle = Math.max(0, Math.min(1, (angle + Math.PI * 0.75) / (Math.PI * 1.5)));
          const newValue = Math.round(draggedComponent.config.minValue + normalizedAngle * (draggedComponent.config.maxValue - draggedComponent.config.minValue));
          
          if (newValue !== draggedComponent.config.currentValue) {
            draggedComponent.config.currentValue = newValue;
            sendMidiMessage(draggedComponent);
            emit('update'); // Notifier le changement
          }
        }
      }
    } else {
      // En mode Edit, déplacer le composant normalement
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

const handleMouseUp = () => {
  if (isDraggingComponent) {
    isDraggingComponent = false;
    if (draggedComponent) {
      // En mode Edit, notifier la mise à jour pour l'historique
      if (props.currentMode === 'edit') {
        emit('update');
      }
      // En mode Run, on a déjà notifié pendant le dragging
      draggedComponent = null;
    }
    gridCanvas.value.style.cursor = 'grab';
    clearTimeout(dragTimeout);
    
    setTimeout(() => {
      panOccurred = false;
    }, 50);
    
    debouncedDraw();
    return;
  }
  
  if (isPanning) {
    isPanning = false;
    gridCanvas.value.style.cursor = 'grab';
    clearTimeout(dragTimeout);
    
    setTimeout(() => {
      panOccurred = false;
    }, 50);
  }
};

// Watchers pour la réactivité
watch(() => props.placedItems, debouncedDraw, { deep: true });
watch(() => props.selectedComponent, debouncedDraw);
watch(() => props.currentMode, () => {
  // Attendre le prochain cycle pour que le DOM soit mis à jour
  nextTick(() => {
    updateCanvasSize();
  });
});

onMounted(() => {
  ctx = gridCanvas.value.getContext('2d');
  updateCanvasSize();
  window.addEventListener('resize', updateCanvasSize);
  
  // Initialiser la position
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
