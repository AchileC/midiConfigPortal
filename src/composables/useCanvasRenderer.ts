import { ref } from "vue";
import type { PlacedItem } from "@/types/config";
import type { RendererState } from "@/lib/canvasRenderer";
import canvasRenderer from "@/lib/canvasRenderer";

export function useCanvasRenderer() {
  const canvasEl = ref<HTMLCanvasElement | null>(null);
  let ctx: CanvasRenderingContext2D | null = null;
  let animationId: number | null = null;
  let pendingState: RendererState | null = null;

  function init(el: HTMLCanvasElement) {
    canvasEl.value = el;
    ctx = el.getContext("2d");
  }

  function resize(width: number, height: number) {
    if (!canvasEl.value) return;
    canvasEl.value.width = width;
    canvasEl.value.height = height;
  }

  function draw(state: RendererState) {
    if (!ctx) return;
    canvasRenderer.drawGrid(ctx, state);
  }

  function drawComponent(item: PlacedItem, state: RendererState) {
    if (!ctx) return;
    canvasRenderer.drawComponent(ctx, item, state);
  }

  function debouncedDraw(state: RendererState) {
    pendingState = state;
    if (animationId) return;
    animationId = requestAnimationFrame(() => {
      if (pendingState && ctx) {
        canvasRenderer.drawGrid(ctx, pendingState);
      }
      animationId = null;
      pendingState = null;
    });
  }

  function resetView(state: RendererState) {
    debouncedDraw(state);
  }

  return {
    init,
    resize,
    draw,
    drawComponent,
    debouncedDraw,
    resetView,
  };
}

export default useCanvasRenderer;
