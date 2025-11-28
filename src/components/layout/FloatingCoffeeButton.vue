<template>
  <a
    href="https://www.buymeacoffee.com/achile"
    target="_blank"
    rel="noopener noreferrer"
    class="floating-coffee-button"
    title="Support development"
  >
    <img
      src="https://img.buymeacoffee.com/button-api/?text=Buy me a coffee&emoji=&slug=achile&button_colour=FFDD00&font_colour=000000&font_family=Cookie&outline_colour=000000&coffee_colour=ffffff"
      alt="Buy me a coffee"
    />
  </a>
</template>

<script setup lang="ts"></script>

<style scoped>
.floating-coffee-button {
  position: fixed;
  bottom: 20px;
  left: 20px;
  z-index: 1000;
  transition: transform 0.2s ease;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.floating-coffee-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}

.floating-coffee-button img {
  display: block;
  height: 40px;
  border-radius: 8px;
}
</style>
