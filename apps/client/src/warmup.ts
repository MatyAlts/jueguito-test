import * as T from "three";

/**
 * Prepara de antemano los shaders y las texturas de lo que hay en la escena.
 *
 * Sin esto, three.js compila el shader de un material y sube su textura la primera vez que el objeto
 * entra en cuadro: al girar la cámara hacia algo nuevo (o al sacar una foto del barrio) el cuadro se
 * frena cientos de milisegundos. Con `compileAsync` la GPU compila en paralelo sin trabar el cuadro.
 * Incluye lo oculto (el propio vecino, que solo se ve en las fotos y la repetición).
 * Solo trabaja cuando cambia la cantidad de objetos de la escena.
 */
export function createWarmup(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, extra: () => Promise<unknown> | void = () => undefined, every = 1500) {
  let lastCount = -1, busy = false, next = 0;
  const textures = new WeakSet<T.Texture>();
  function warm() {
    busy = true;
    scene.traverse(object => {
      const material = (object as T.Mesh).material as T.Material | T.Material[] | undefined;
      if (!material) return;
      for (const m of Array.isArray(material) ? material : [material])
        for (const value of Object.values(m)) if (value instanceof T.Texture && !textures.has(value)) {
          textures.add(value);
          // Sube la imagen ya (una sola vez); después solo se vuelve a subir si la textura cambia.
          if (value.image) renderer.initTexture(value);
        }
    });
    // extra: otras variantes de shader (la foto del barrio se dibuja en una imagen, no en pantalla).
    void Promise.all([renderer.compileAsync(scene, camera), extra()]).catch(() => undefined).finally(() => { busy = false; });
  }
  return (now: number) => {
    if (busy || now < next) return;
    next = now + every;
    let count = 0;
    scene.traverse(object => { if ((object as T.Mesh).isMesh || (object as T.Sprite).isSprite) count++; });
    if (count === lastCount) return;
    lastCount = count;
    warm();
  };
}
