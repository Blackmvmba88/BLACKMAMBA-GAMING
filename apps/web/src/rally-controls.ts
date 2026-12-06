import type { Controls } from "./rally-engine";

export const keys = new Map<string, keyof Controls>([
  ["ArrowUp", "throttle"], ["KeyW", "throttle"],
  ["ArrowDown", "brake"], ["KeyS", "brake"],
  ["ArrowLeft", "left"], ["KeyA", "left"],
  ["ArrowRight", "right"], ["KeyD", "right"],
  ["Space", "drift"],
]);
export const buttons = [
  ["left", "Izquierda"], ["right", "Derecha"], ["drift", "Derrape"],
  ["brake", "Freno"], ["throttle", "Acelerar"],
] as const;
export function clock(seconds: number) {
  const centiseconds = Math.round(seconds * 100);
  const minutes = Math.floor(centiseconds / 6000);
  return `${minutes}:${((centiseconds % 6000) / 100).toFixed(2).padStart(5, "0")}`;
}
