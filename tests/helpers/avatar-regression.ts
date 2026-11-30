import { expect } from "vitest";
import type { Page } from "@playwright/test";
import type { ActorState } from "../../packages/shared/src/protocol";
import type * as Three from "three";
import type { createAvatar } from "../../apps/client/src/avatar";

export async function checkAvatarRegression(page: Page, origin: string) {
  await page.goto(origin);
  await page.addScriptTag({ type: "module", content: String.raw`
    const avatarPath = "/src/avatar.ts";
    const productionSource = await (await fetch(avatarPath)).text();
    const threePath = productionSource.match(/from\s+"([^"]*\/three\.js[^"]*)"/)?.[1];
    if (!threePath) throw Error("No se encontró Three en el módulo real del cliente.");
    window.avatarProbe = { T: await import(threePath), avatarModule: await import(avatarPath) };
  ` });
  await page.waitForFunction(() => "avatarProbe" in window);
  const observations = await page.evaluate(() => {
    const { T, avatarModule } = (window as unknown as {
      avatarProbe: { T: typeof Three; avatarModule: { createAvatar: typeof createAvatar } };
    }).avatarProbe;
    const name = "Tito F.L.";
    const avatar = avatarModule.createAvatar(name, 0);
    const neighbor = avatarModule.createAvatar("Porota", 1);
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    const width = 512, height = 112;
    renderer.setSize(width, height, false);
    const scene = new T.Scene();
    scene.background = new T.Color(0x000000);
    scene.add(avatar.root, new T.HemisphereLight(0xffffff, 0xffffff, 2));
    const camera = new T.OrthographicCamera(-0.47, 0.47, 0.103, -0.103, 0.01, 8);
    camera.position.set(0, 2.14, -3);
    camera.lookAt(0, 2.14, 0);
    const copied = document.createElement("canvas");
    copied.width = width;
    copied.height = height;
    const ctx = copied.getContext("2d", { willReadFrequently: true })!;
    const pixels = () => ctx.getImageData(0, 0, width, height).data;
    function render() {
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, 0, 0);
      return pixels();
    }
    function mask(rgba: Uint8ClampedArray) {
      return Array.from({ length: width * height }, (_, i) =>
        rgba[4 * i] > 180 && rgba[4 * i + 1] > 170 && rgba[4 * i + 2] > 140);
    }
    // Generate the expected spelling independently of the nameplate texture.
    ctx.fillStyle = "#312b2a";
    ctx.fillRect(0, 0, width, height);
    ctx.font = "bold 56px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff3d6";
    ctx.fillText(name, 256, 55, 446);
    const glyphs = mask(pixels());
    function compareName(yaw: number) {
      avatar.root.rotation.y = yaw;
      const actual = mask(render());
      const union = actual.filter((bit, index) => bit || glyphs[index]).length;
      const overlap = actual.filter((bit, index) => bit && glyphs[index]).length;
      return overlap / union;
    }
    const state: ActorState = {
      id: "a", name, team: 0, acknowledged: 0, yaw: 0, downUntil: 0,
      position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 },
      face: { gazeX: 0, gazeY: 0, mouth: 0, emotion: 0 },
    };
    function pose(target: typeof avatar, gazeX: number) {
      const actor = { ...state, face: { ...state.face, gazeX } };
      for (let frame = 1; frame <= 45; frame++) target.update(actor, frame, frame / 30);
    }
    function matrices(target: typeof avatar) {
      const body = target.root.children.find(obj => obj instanceof T.InstancedMesh);
      if (!(body instanceof T.InstancedMesh)) throw Error("No se encontró la geometría del cuerpo.");
      return Array.from(body.instanceMatrix.array);
    }
    function darkCentroid() {
      const data = render();
      let weighted = 0, count = 0;
      for (let y = 24; y < 89; y++) for (let x = 20; x < width - 20; x++) {
        const i = (y * width + x) * 4;
        if (Math.max(data[i], data[i + 1], data[i + 2]) < 95) {
          weighted += x;
          count++;
        }
      }
      if (count < 100) throw Error("No se distinguen las pupilas renderizadas.");
      return weighted / count;
    }
    try {
      const front = compareName(0);
      const back = compareName(Math.PI);
      avatar.root.rotation.y = 0;
      camera.left = -0.30;
      camera.right = 0.30;
      camera.top = 0.058;
      camera.bottom = -0.058;
      camera.position.set(0, 1.47, -3);
      camera.lookAt(0, 1.47, 0);
      camera.updateProjectionMatrix();
      pose(neighbor, 0);
      const otherBefore = matrices(neighbor);
      pose(avatar, -1);
      const left = darkCentroid();
      const firstPose = matrices(avatar);
      camera.position.set(2, 1.47, 2);
      camera.lookAt(0, 1.47, 0);
      render();
      avatar.update({ ...state, face: { ...state.face, gazeX: -1 } }, 45, 1.5);
      const rotated = matrices(avatar);
      camera.position.set(0, 1.47, -3);
      camera.lookAt(0, 1.47, 0);
      pose(avatar, 1);
      const right = darkCentroid();
      const actorMoved = matrices(avatar).some((value, i) => value !== firstPose[i]);
      const observerChangedActor = rotated.some((value, i) => value !== firstPose[i]);
      const neighborChanged = matrices(neighbor).some((value, i) => value !== otherBefore[i]);
      return { front, back, left, right, actorMoved, observerChangedActor, neighborChanged };
    } finally {
      avatar.dispose();
      neighbor.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  });
  expect(observations.front).toBeGreaterThan(0.92);
  expect(observations.back).toBeGreaterThan(0.92);
  expect(Math.abs(observations.right - observations.left)).toBeGreaterThan(15);
  expect(observations.actorMoved).toBe(true);
  expect(observations.observerChangedActor).toBe(false);
  expect(observations.neighborChanged).toBe(false);
  return observations;
}


