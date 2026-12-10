import * as T from "three";
import {keyText,type GameSettings} from "./settings";
export function applyViewSettings(settings:GameSettings,renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,scene:T.Scene){
  settings.subscribe(()=>{
    const pref=settings.value;camera.fov=pref.fov;camera.updateProjectionMatrix();
    // En Automática arranca como Media y después la ajusta el bucle de cuadros (main.ts) según cómo rinda la PC.
    const ratio=pref.quality==="low"?.72:pref.quality==="high"?Math.min(2,window.devicePixelRatio*1.2):Math.min(window.devicePixelRatio,1.5);
    renderer.setPixelRatio(ratio);renderer.shadowMap.enabled=pref.quality==="high";
    const sun=scene.children.find((n):n is T.DirectionalLight=>n instanceof T.DirectionalLight);
    if(sun){sun.castShadow=renderer.shadowMap.enabled;Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.001;}
    scene.traverse(n=>{if(n instanceof T.Mesh){n.castShadow=renderer.shadowMap.enabled;n.receiveShadow=renderer.shadowMap.enabled;}});
    const keys=pref.keys,label=(k:keyof typeof keys)=>keyText(keys[k]);
    document.getElementById("controls")!.textContent=(["KeyW","KeyA","KeyS","KeyD"] as const).map(label).join("")+" para caminar · "+label("Space")+" para saltar · "+label("KeyQ")+": caras · "+label("KeyQ")+" + clic: avisos · "+label("KeyE")+": mirada · "+label("KeyE")+" + clic: bizco";
  });
}
export function roomFailure(error:unknown){
 const message=error instanceof Error?error.message:String(error);
 if(/full|locked|seat|plazas|llena|filtr|reserv/i.test(message))return "La sala está llena. Pedile a tu pareja el link de otra sala.";
 if(/not found|not exist|invalid room|not available|desapareci|no existe|expired/i.test(message))return "No encontramos esa sala. Pedí un código nuevo o volvé a la portada.";
 if(/protocol|versi/i.test(message))return "La sala usa otra versión. Actualizá la página para volver a entrar.";
 return "No pudimos conectar con el barrio. Revisá la conexión y volvé a intentar.";
}
