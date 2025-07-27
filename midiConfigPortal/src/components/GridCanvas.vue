<template>
  <div class="canvas-container">
    <canvas id="gridCanvas" ref="gridCanvas"></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useMidi } from '../composables/useMidi.js';

const props = defineProps({
  placedItems: Array,
  selectedComponent: Object
});

const emit = defineEmits(['componentClick', 'drop', 'update']);

const { midiState, sendControlChange, getControllerCC } = useMidi();

const gridCanvas = ref(null);
let ctx = null;

const gridSize = 30;
let canvasWidth = 600;
let canvasHeight = 400;

// Variables pour gérer le zoom et le pan
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let isDragging = false;
let dragOccurred = false;
let lastMouseX = 0;
let lastMouseY = 0;

// Fonctions de dessin
function updateCanvasSize() {
  if (!gridCanvas.value) return;
  
  const container = gridCanvas.value.parentElement;
  canvasWidth = container.clientWidth;
  canvasHeight = container.clientHeight;
  
  gridCanvas.value.width = canvasWidth;
  gridCanvas.value.height = canvasHeight;
  
  drawGrid();
}

function drawGrid() {
  if (!ctx) return;
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(offsetX, offsetY);

  ctx.strokeStyle = '#eee';
  ctx.lineWidth = 0.5 / scale;

  const visibleLeft = -offsetX;
  const visibleTop = -offsetY;
  const visibleRight = visibleLeft + canvasWidth / scale;
  const visibleBottom = visibleTop + canvasHeight / scale;

  // Lignes verticales
  const startX = Math.floor(visibleLeft / gridSize) * gridSize;
  const endX = Math.ceil(visibleRight / gridSize) * gridSize;
  for (let x = startX; x <= endX; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, visibleTop);
    ctx.lineTo(x, visibleBottom);
    ctx.stroke();
  }

  // Lignes horizontales
  const startY = Math.floor(visibleTop / gridSize) * gridSize;
  const endY = Math.ceil(visibleBottom / gridSize) * gridSize;
  for (let y = startY; y <= endY; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(visibleLeft, y);
    ctx.lineTo(visibleRight, y);
    ctx.stroke();
  }

  // Redessiner les éléments placés
  props.placedItems.forEach(item => {
    drawItem(item);
  });

  ctx.restore();
}

function drawItem(item) {
  if (!ctx) return;
  
  const { type, x, y, config } = item;
  
  // Dessiner selon le type
  switch (type) {
    case 'waveform_selector':
      drawWaveformSelector(x, y, config);
      break;
    case 'octave_control':
      drawOctaveControl(x, y, config);
      break;
    case 'toggle_button':
      drawToggleButton(x, y, config);
      break;
    case 'oscillator_2':
      drawOscillator2(x, y, config);
      break;
    case 'fm_oscillator':
    case 'fm_modulation':
      drawFMOscillator(x, y, config);
      break;
    case 'ring_modulation':
      drawRingModulation(x, y, config);
      break;
    case 'noise':
      drawNoise(x, y, config);
      break;
    case 'oscillators_mix':
      drawOscillatorsMix(x, y, config);
      break;
    case 'amplitude_envelope':
    case 'pitch_envelope':
    case 'fm_envelope':
    case 'ring_mod_envelope':
    case 'filter_envelope':
      drawEnvelope(x, y, config, type);
      break;
    case 'filter':
      drawFilter(x, y, config);
      break;
    case 'lfo':
      drawLFO(x, y, config);
      break;
    case 'lfo_destination':
      drawLFODestination(x, y, config);
      break;
    case 'reverb':
      drawReverb(x, y, config);
      break;
    case 'delay':
      drawDelay(x, y, config);
      break;
    case 'wavefolder':
      drawWavefolder(x, y, config);
      break;
    case 'synth_main_ctrls':
      drawSynthMainCtrls(x, y, config);
      break;
    default:
      // Fallback simple
      ctx.fillStyle = '#007bff';
      ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
      ctx.fillStyle = 'white';
      ctx.font = `bold ${12 / scale}px Arial`;
      ctx.textAlign = 'center';
      ctx.fillText(config.label || type, x + gridSize / 2, y + gridSize / 2);
  }
  
  // Bordure de sélection
  if (props.selectedComponent && props.selectedComponent.config.id === config.id) {
    ctx.strokeStyle = '#ff6b35';
    ctx.lineWidth = 3 / scale;
    ctx.strokeRect(x - 3, y - 3, gridSize + 6, gridSize + 6);
    
    // Ombre de sélection
    ctx.shadowColor = '#ff6b35';
    ctx.shadowBlur = 8 / scale;
    ctx.strokeRect(x - 3, y - 3, gridSize + 6, gridSize + 6);
    ctx.shadowBlur = 0;
  }
}

function drawWaveformSelector(x, y, config) {
  const waveformColors = ['#666', '#007bff', '#28a745', '#ffc107', '#dc3545', '#17a2b8'];
  ctx.fillStyle = waveformColors[config.waveform] || '#666';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'white';
  ctx.font = `bold ${14 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'OSC1', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${10 / scale}px Arial`;
  ctx.fillText(`${config.waveform}`, x + gridSize / 2, y + gridSize / 2 + 10);
}

function drawOctaveControl(x, y, config) {
  ctx.fillStyle = '#4CAF50';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'white';
  ctx.font = `bold ${14 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'OCT', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${10 / scale}px Arial`;
  ctx.fillText(`${config.value}`, x + gridSize / 2, y + gridSize / 2 + 10);
}

function drawToggleButton(x, y, config) {
  ctx.fillStyle = config.pressed ? (config.colorOn || '#4CAF50') : (config.colorOff || '#f0f0f0');
  ctx.fillRect(x + 4, y + 4, gridSize - 8, gridSize - 8);
  
  ctx.strokeStyle = '#ccc';
  ctx.lineWidth = 1 / scale;
  ctx.strokeRect(x + 4, y + 4, gridSize - 8, gridSize - 8);
  
  const textColor = config.pressed ? 'white' : 'black';
  ctx.fillStyle = textColor;
  ctx.font = `bold ${12 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'BTN', x + gridSize / 2, y + gridSize / 2);
}

function drawOscillator2(x, y, config) {
  ctx.fillStyle = '#ffb048';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'white';
  ctx.font = `bold ${12 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'OSC2', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`${config.waveform}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawFMOscillator(x, y, config) {
  ctx.fillStyle = '#8FFF8F';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'black';
  ctx.font = `bold ${11 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'FM', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`F:${config.frequency}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawRingModulation(x, y, config) {
  ctx.fillStyle = '#ffb048';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'white';
  ctx.font = `bold ${11 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'RING', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`${config.frequency}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawNoise(x, y, config) {
  ctx.fillStyle = '#B5B5B5';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'white';
  ctx.font = `bold ${12 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'NOISE', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`${config.level}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawOscillatorsMix(x, y, config) {
  ctx.fillStyle = '#FFC3C3';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'black';
  ctx.font = `bold ${11 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'MIX', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`${config.mix}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawEnvelope(x, y, config, type) {
  const colors = {
    'amplitude_envelope': '#53ffeb',
    'pitch_envelope': '#abfcf3',
    'fm_envelope': '#8FFF8F',
    'ring_mod_envelope': '#ffb048',
    'filter_envelope': '#f98585'
  };
  
  ctx.fillStyle = colors[type] || '#53ffeb';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'black';
  ctx.font = `bold ${10 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'ENV', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${8 / scale}px Arial`;
  ctx.fillText(`A:${config.attack}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawFilter(x, y, config) {
  ctx.fillStyle = '#fdbcbc';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'black';
  ctx.font = `bold ${11 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'FILTER', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`${config.cutoff}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawLFO(x, y, config) {
  ctx.fillStyle = '#ed85f9';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'white';
  ctx.font = `bold ${12 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'LFO', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`${config.frequency}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawLFODestination(x, y, config) {
  ctx.fillStyle = '#ed85f9';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'white';
  ctx.font = `bold ${10 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'LFO DST', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${8 / scale}px Arial`;
  ctx.fillText(`P:${config.pitch}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawReverb(x, y, config) {
  ctx.fillStyle = '#ed85f9';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'white';
  ctx.font = `bold ${11 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'REVERB', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`${config.time}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawDelay(x, y, config) {
  ctx.fillStyle = '#ed85f9';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'white';
  ctx.font = `bold ${11 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'DELAY', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`${config.time}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawWavefolder(x, y, config) {
  ctx.fillStyle = '#ed85f9';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'white';
  ctx.font = `bold ${10 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'WFOLD', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`${config.amount}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

function drawSynthMainCtrls(x, y, config) {
  ctx.fillStyle = '#dda68b';
  ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
  
  ctx.fillStyle = 'black';
  ctx.font = `bold ${10 / scale}px Arial`;
  ctx.textAlign = 'center';
  ctx.fillText(config.label || 'MAIN', x + gridSize / 2, y + gridSize / 2 - 4);
  ctx.font = `${9 / scale}px Arial`;
  ctx.fillText(`G:${config.glide}`, x + gridSize / 2, y + gridSize / 2 + 8);
}

// Gestion des interactions
function isPointInComponent(x, y, item) {
  // Ajouter une petite marge pour faciliter la sélection
  const margin = 2;
  return x >= item.x - margin && x <= item.x + gridSize + margin &&
         y >= item.y - margin && y <= item.y + gridSize + margin;
}

function getComponentAtPosition(worldX, worldY) {
  // Recherche en ordre inverse pour prendre le composant du dessus
  for (let i = props.placedItems.length - 1; i >= 0; i--) {
    if (isPointInComponent(worldX, worldY, props.placedItems[i])) {
      return props.placedItems[i];
    }
  }
  return null;
}

function handleCanvasClick(e) {
  if (isDragging || dragOccurred) return;
  
  const rect = gridCanvas.value.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;
  
  const worldX = (mouseX / scale) - offsetX;
  const worldY = (mouseY / scale) - offsetY;
  
  const clickedItem = getComponentAtPosition(worldX, worldY);
  
  if (clickedItem) {
    if (clickedItem.type === 'toggle_button') {
      clickedItem.config.pressed = !clickedItem.config.pressed;
      sendMidiMessage(clickedItem);
    }
    emit('componentClick', clickedItem);
    
    // Ajouter un petit effet de feedback visuel
    const canvas = gridCanvas.value;
    if (canvas) {
      canvas.style.cursor = 'pointer';
      setTimeout(() => {
        canvas.style.cursor = 'grab';
      }, 100);
    }
  } else {
    // Désélectionner si on clique dans le vide
    emit('componentClick', null);
  }
  
  drawGrid();
}

function handleDrop(e) {
  e.preventDefault();
  const droppedType = e.dataTransfer.getData('text/plain');
  if (!droppedType || !gridCanvas.value) return;

  const rect = gridCanvas.value.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  const worldX = (mouseX / scale) - offsetX;
  const worldY = (mouseY / scale) - offsetY;

  const gridX = Math.floor(worldX / gridSize) * gridSize;
  const gridY = Math.floor(worldY / gridSize) * gridSize;

  emit('drop', { type: droppedType, x: gridX, y: gridY });
}

function sendMidiMessage(component) {
  if (!midiState.isInitialized) return;
  
  const { config } = component;
  
  switch (component.type) {
    case 'toggle_button':
      const buttonValue = config.pressed ? config.valueOn : config.valueOff;
      sendControlChange(config.ccNumber, buttonValue, config.midiChannel);
      break;
    default:
      sendControlChange(config.ccNumber, config.value || 0, config.midiChannel);
  }
}

// Gestion du zoom et pan
const handleWheel = (e) => {
  e.preventDefault();
  
  const rect = gridCanvas.value.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;
  
  const worldX = (mouseX / scale) - offsetX;
  const worldY = (mouseY / scale) - offsetY;
  
  const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
  const newScale = Math.max(0.1, Math.min(5, scale * zoomFactor));
  
  offsetX = (mouseX / newScale) - worldX;
  offsetY = (mouseY / newScale) - worldY;
  
  scale = newScale;
  drawGrid();
};

let dragTimeout;
const handleMouseDown = (e) => {
  if (e.button === 0 && e.target === gridCanvas.value) {
    dragTimeout = setTimeout(() => {
      isDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      gridCanvas.value.style.cursor = 'grabbing';
    }, 100);
  }
};

const handleMouseMove = (e) => {
  if (isDragging) {
    dragOccurred = true;
    const deltaX = e.clientX - lastMouseX;
    const deltaY = e.clientY - lastMouseY;
    
    offsetX += deltaX / scale;
    offsetY += deltaY / scale;
    
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    
    drawGrid();
  }
};

const handleMouseUp = (e) => {
  if (dragTimeout) {
    clearTimeout(dragTimeout);
    dragTimeout = null;
  }
  
  isDragging = false;
  gridCanvas.value.style.cursor = 'grab';
  
  setTimeout(() => {
    dragOccurred = false;
  }, 10);
};

// Exposer des méthodes publiques
defineExpose({
  drawGrid,
  resetView: () => {
    scale = 1;
    offsetX = 0;
    offsetY = 0;
    drawGrid();
  }
});

onMounted(() => {
  if (gridCanvas.value) {
    ctx = gridCanvas.value.getContext('2d');
    updateCanvasSize();

    gridCanvas.value.addEventListener('click', handleCanvasClick);
    gridCanvas.value.addEventListener('dragover', (e) => e.preventDefault());
    gridCanvas.value.addEventListener('drop', handleDrop);
    gridCanvas.value.addEventListener('wheel', handleWheel);
    gridCanvas.value.addEventListener('mousedown', handleMouseDown);
    gridCanvas.value.addEventListener('mousemove', handleMouseMove);
    gridCanvas.value.addEventListener('mouseup', handleMouseUp);
    gridCanvas.value.addEventListener('mouseleave', handleMouseUp);
    
    gridCanvas.value.style.cursor = 'grab';
    window.addEventListener('resize', updateCanvasSize);
  }
});

onUnmounted(() => {
  if (gridCanvas.value) {
    gridCanvas.value.removeEventListener('click', handleCanvasClick);
    gridCanvas.value.removeEventListener('dragover', (e) => e.preventDefault());
    gridCanvas.value.removeEventListener('drop', handleDrop);
    gridCanvas.value.removeEventListener('wheel', handleWheel);
    gridCanvas.value.removeEventListener('mousedown', handleMouseDown);
    gridCanvas.value.removeEventListener('mousemove', handleMouseMove);
    gridCanvas.value.removeEventListener('mouseup', handleMouseUp);
    gridCanvas.value.removeEventListener('mouseleave', handleMouseUp);
  }
  window.removeEventListener('resize', updateCanvasSize);
});
</script>

<style scoped>
.canvas-container {
  position: relative;
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #e9e9e9;
  height: 100%;
}

#gridCanvas {
  border: none;
  background-color: #fff;
  display: block;
  width: 100%;
  height: 100%;
  user-select: none;
}
</style>
