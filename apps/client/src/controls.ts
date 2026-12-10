import {keyText,type GameSettings} from "./feel/settings";
import {socialKinds,type SocialKind} from "../../../packages/shared/src/social";
import type { Face, InputIntent } from "../../../packages/shared/src/protocol";

const limit = (value: number, min: number, max: number) => Math.max(min, Math.min(value,max));
const expressions = ["Sorpresa", "Miedo", "Asco", "Bronca", "Mareo", "Orgullo"];
const calls=["Señalar","Ayuda","Material","Gesto","Grito","Risa"];
/** Lo marca la pantalla completa cuando el navegador entrega todas las teclas al juego. */
export const fullscreenKeys = { locked: false };
const keyboardLocked = () => fullscreenKeys.locked && Boolean(document.fullscreenElement);

export class Controls {
  private page:"caras"|"barrio"="caras";
  private cursorX = 0;
  private cursorY = 0;
  private readonly wheel = document.getElementById("wheel")!;
  private readonly choices: HTMLElement[] = [];
  /** Rueda de emotes de la tecla B (la dibuja emote-wheel.ts); -1 = nada elegido. */
  private emoteChosen = -1;
  emotes?: { open(): void; choose(index: number): void; hide(): void; readonly size: number; send(index: number): void };
  private chosen = 0;

  private showChoice() {
    this.wheel.dataset.page=this.page;
    this.wheel.querySelector("b")!.textContent=this.page==="caras"?"Clic: avisos":"Soltá "+keyText(this.settings.value.keys.KeyQ)+" para enviar";
    this.choices.forEach((choice,i) => {
      choice.classList.toggle("selected",i===this.chosen);
      choice.textContent=(this.page==="caras"?expressions:calls)[i];
    });
    if(this.page==="barrio")return;
    this.face.emotion = this.chosen + 1;
    this.face.mouth = [.85,.55,.25,.35,.68,.12][this.chosen];
  }
  readonly keys = new Set<string>();
  readonly face: Face = { gazeX:0,gazeY:0,mouth:0,emotion:0 };
  yaw = 0;
  pitch = 0;
  enabled = false;
  charging = false;
  chargedAt = 0;
  private action: InputIntent["action"] = "none";
  private jump = false;
  /** Ctrl apretado con el teclado tomado en pantalla completa. */
  private ctrl = false;
  private sequence = 0;

  constructor(canvas: HTMLCanvasElement, feedback: (message: string) => void, pause: () => void, signal:(kind:SocialKind)=>void, private readonly settings:GameSettings) {
    expressions.forEach((name,i) => {
      const choice = document.createElement("span");
      choice.textContent = name;
      const angle = i * Math.PI / 3 - Math.PI / 2;
      choice.style.left = (50 + Math.cos(angle)*37) + "%";
      choice.style.top = (50 + Math.sin(angle)*38) + "%";
      this.wheel.append(choice); this.choices.push(choice);
    });
    window.addEventListener("keydown", event => {
      // Ctrl no se puede asignar en Teclas: corre solo con el teclado tomado en pantalla completa.
      if (event.code === "ControlLeft" || event.code === "ControlRight") this.ctrl = keyboardLocked();
      if (!this.enabled || event.repeat) return;
      if(document.querySelector("dialog[open]")||event.target instanceof HTMLInputElement||event.target instanceof HTMLSelectElement)return;
      const code=settings.key(event.code);if(!code)return;
      if (code === "Escape") { pause(); return; }
      this.keys.add(code);
      if (code === "Space") { event.preventDefault(); this.jump = true; }
      if (code === "KeyB" && this.emotes) {
        this.emoteChosen=-1; this.cursorX=0; this.cursorY=0; this.emotes.open();
      }
      if (code === "KeyQ") {
        this.page="caras"; this.cursorX=0; this.cursorY=0; this.wheel.hidden=false;
        this.showChoice(); feedback((this.page==="caras"?expressions:calls)[this.chosen]);
      }
    });
    window.addEventListener("keyup",event => {
      if (event.code === "ControlLeft" || event.code === "ControlRight") this.ctrl = false;
      const code=settings.key(event.code);this.keys.delete(code);
      if (code==="KeyE")this.face.cross=0;
      if (code === "KeyB" && this.emotes) {
        if(this.enabled && this.emoteChosen>=0) this.emotes.send(this.emoteChosen);
        this.emotes.hide(); this.emoteChosen=-1;
      }
      if (code === "KeyQ") {
        if(!this.wheel.hidden&&this.enabled&&this.page==="barrio")signal(socialKinds[this.chosen]);
        this.wheel.hidden=true;
      }
    });
    window.addEventListener("blur",() => this.clear());
    window.addEventListener("mousemove",event => {
      if (!this.enabled) return;
      if (!document.pointerLockElement && !this.keys.has("KeyQ") && !this.keys.has("KeyE") && !this.keys.has("KeyB")
        && (event.target !== canvas || event.buttons === 0)) return;
      if (this.keys.has("KeyB") && this.emotes) {
        // Mientras se elige un emote la cámara no gira: el mouse apunta una porción de la rueda.
        this.cursorX=limit(this.cursorX+event.movementX,-80,80);
        this.cursorY=limit(this.cursorY+event.movementY,-80,80);
        const n=this.emotes.size;
        const next=Math.hypot(this.cursorX,this.cursorY)>12 && n
          ? (Math.round((Math.atan2(this.cursorY,this.cursorX)+Math.PI/2)/(2*Math.PI/n))%n+n)%n : -1;
        if(next!==this.emoteChosen){this.emoteChosen=next;this.emotes.choose(next);}
      } else if (this.keys.has("KeyQ")) {
        this.cursorX=limit(this.cursorX+event.movementX,-80,80);
        this.cursorY=limit(this.cursorY+event.movementY,-80,80);
        if (Math.hypot(this.cursorX,this.cursorY)>9) {
          this.chosen=(Math.round((Math.atan2(this.cursorY,this.cursorX)+Math.PI/2)/(Math.PI/3))+6)%6;
          this.showChoice(); feedback((this.page==="caras"?expressions:calls)[this.chosen]);
        }
      } else if (this.keys.has("KeyE")) {
        this.face.gazeX=limit(this.face.gazeX+event.movementX*.014,-1,1);
        this.face.gazeY=limit(this.face.gazeY-event.movementY*.014,-1,1);
      } else {
        this.yaw-=event.movementX*.002*settings.value.sensitivity;
        this.pitch=limit(this.pitch-event.movementY*.002*settings.value.sensitivity*(settings.value.invert?-1:1),-1.22,1.22);
        this.face.gazeX=limit(event.movementX*.04,-1,1);
        this.face.gazeY=this.pitch/1.22;
      }
    });
    canvas.addEventListener("contextmenu",event => event.preventDefault());
    canvas.addEventListener("mousedown",event => {
      if (!this.enabled) return;
      if(event.button===0 && this.keys.has("KeyQ")){
        this.page=this.page==="caras"?"barrio":"caras";this.chosen=0;this.cursorX=0;this.cursorY=0;
        this.showChoice();feedback(this.page==="barrio"?"Elegí un aviso y soltá "+keyText(this.settings.value.keys.KeyQ):"Elegí una cara");return;
      }
      if(event.button===0 && this.keys.has("KeyE")){
        this.face.cross=this.face.cross?0:1;feedback(this.face.cross?"¡Se te cruzaron los ojos!":"Mirada derecha");return;
      }
      if (!document.pointerLockElement) canvas.requestPointerLock?.()?.catch(() => {});
      if (event.button === 0) { this.action="grab"; feedback("¡Ahí va la mano!"); }
      if (event.button === 2) { this.charging=true; this.chargedAt=performance.now(); feedback("Soltá para revolear"); }
    });
    window.addEventListener("mouseup",event => {
      if (!this.enabled || event.button !== 2 || !this.charging) return;
      this.charging=false; this.action="throw"; feedback("¡Atajate!");
    });
  }

  clear() {
    this.wheel.hidden=true;
    this.emotes?.hide(); this.emoteChosen=-1;
    this.keys.clear(); this.ctrl=false; this.charging=false; this.action="none"; this.jump=false;
    this.face.mouth=0; this.face.emotion=0;this.face.cross=0;
  }

  next(): InputIntent {
    const horizontal=Number(this.keys.has("KeyD"))-Number(this.keys.has("KeyA"));
    const vertical=Number(this.keys.has("KeyW"))-Number(this.keys.has("KeyS"));
    const norm=Math.max(1,Math.hypot(horizontal,vertical));
    const intent: InputIntent = {
      sequence:++this.sequence, forward:vertical/norm, strafe:horizontal/norm, yaw:this.yaw,
      // Correr (ODD-09): Shift, o Ctrl en pantalla completa con el teclado tomado (fuera de ahí Ctrl+W cierra la pestaña).
      sprint:this.keys.has("ShiftLeft") || (keyboardLocked() && this.ctrl),
      // Mientras Espacio siga apretado el salto se mantiene: soltarlo antes corta la subida.
      jump:this.jump || this.keys.has("Space"), action:this.action === "none" && this.charging ? "charge" : this.action, face:{...this.face},
    };
    this.jump=false; this.action="none";
    return intent;
  }
}




