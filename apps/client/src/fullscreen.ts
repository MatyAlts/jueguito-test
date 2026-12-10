import { fullscreenKeys } from "./controls";

/**
 * Pantalla completa desde el menú de pausa (ODD-09). Con Keyboard Lock (Chrome y Edge) el juego recibe
 * todas las teclas: Ctrl+W ya no cierra la pestaña y Ctrl también corre. Para salir se mantiene Esc.
 */
interface KeyboardLock { lock(codes?: string[]): Promise<void>; unlock(): void }
const keyboard = () => (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;

export function createFullscreen(resume: () => void) {
  const button = document.getElementById("fullscreen") as HTMLButtonElement;
  const note = document.getElementById("fullscreen-note")!;
  const supported = Boolean(document.documentElement.requestFullscreen);
  button.hidden = note.hidden = !supported;
  function refresh() {
    const on = Boolean(document.fullscreenElement);
    button.firstChild!.textContent = on ? "Salir de pantalla completa " : "Pantalla completa ";
    button.querySelector("span")!.textContent = on ? (fullscreenKeys.locked ? "Ctrl corre" : "Ctrl no disponible") : "Ctrl también corre";
  }
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) { fullscreenKeys.locked = false; keyboard()?.unlock(); }
    refresh();
  });
  button.onclick = async () => {
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    try {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
      // Sin Keyboard Lock (Firefox, Safari) la pantalla completa sirve igual, pero Ctrl no corre.
      await keyboard()?.lock().then(() => { fullscreenKeys.locked = true; }, () => { fullscreenKeys.locked = false; });
    } catch { return; }
    refresh();
    resume();
  };
  refresh();
}
