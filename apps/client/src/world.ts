import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function createNeighborhood() {
  const scene = new T.Scene();
  scene.background = new T.Color(0xc1e0db);
  scene.fog = new T.FogExp2(0xc1e0db, 0.009);
  const sun = new T.DirectionalLight(0xffedca, 2.3);
  sun.position.set(-20, 35, 16);
  scene.add(sun, new T.HemisphereLight(0xffedd1, 0x889970, 2));
  const materials = new Map<number, T.MeshStandardMaterial>();
  function prop(geometry: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    let material = materials.get(color);
    if (!material) {
      material = new T.MeshStandardMaterial({ color, flatShading: true });
      materials.set(color, material);
    }
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }
  function block(w: number,h: number,d: number,c: number,x: number,y: number,z: number) {
    return prop(new RoundedBoxGeometry(w,h,d,1, Math.min(.14,w/4,h/4,d/4)),c,x,y,z);
  }
  function disk(r: number,h: number,c: number,x: number,y: number,z: number) {
    return prop(new T.CylinderGeometry(r,r,h,40),c,x,y,z);
  }
  function sign(label: string, width: number, height: number, x: number,y: number,z: number) {
    const canvas = document.createElement("canvas");
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#245e51"; ctx.fillRect(0,0,512,128);
    ctx.fillStyle = "#fff2c8"; ctx.font = "bold 77px Georgia"; ctx.textAlign = "center";
    ctx.fillText(label,256,89,485);
    const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(new T.PlaneGeometry(width,height), new T.MeshBasicMaterial({map:texture}));
    mesh.position.set(x,y,z); scene.add(mesh);
  }
  block(144,.3,144,0x93b57c,0,-.33,0);
  block(98,.18,7,0xb6a095,0,-.08,0);
  block(7,.19,98,0xb6a095,0,-.07,0);
  disk(12,.3,0xb6a095,0,.01,0);
  disk(8,.44,0xe1c9a0,0,.06,0);
  disk(7.3,.48,0x98b36f,0,.1,0);
  block(8,3.8,5,0xe8b96d,0,2.2,-1);
  block(8.6,.4,5.5,0x93593b,0,4.25,-1);
  block(2,2.6,.13,0x297467,0,1.7,1.56);
  for (const x of [-2.6,2.6]) block(2.2,1.6,.14,0x66aba0,x,2.05,1.56);
  for (let i=0;i<10;i++) {
    const stripe = block(.82,.18,1.35,i%2 ? 0xf8e5bb : 0xd56b45,-3.69+i*.82,3.25,1.87);
    stripe.rotation.x=.22;
  }
    sign("Súper Tito",6.6,1.2,0,4.65,1.84);
  sign("ABIERTO",1.28,.34,0,2.15,1.65);
  for (const side of [-1,1]) {
    for (let i=0;i<6;i++) {
      block(.48,.03,2,0xf3dfb8,side*(10+i*.82),.09,0);
      block(2,.03,.48,0xf3dfb8,0,.10,side*(10+i*.82));
    }
    for (const z of [-17,17]) {
      const x = side * 4.6;
      disk(.14,3.7,0x52645c,x,1.82,z);
      const lamp = prop(new T.SphereGeometry(.34,8,6),0xffeab7,x,3.75,z);
      lamp.scale.y = .8;
      disk(.41,.14,0x47645d,x,4.02,z);
      block(2.2,.18,.65,0xa56c42,x+side*1.8,.65,z);
      block(2.2,.52,.14,0xca9060,x+side*1.8,1.06,z+.37);
      for (const offset of [-.8,.8]) block(.15,.62,.5,0x5d7465,x+side*1.8+offset,.3,z);
    }
  }
  const teams = [0xde765a,0x709dad,0xdda84e,0x9d83a2];
  for (let i=0;i<4;i++) {
    const x = i%2 ? 15 : -15, z = i<2 ? -14 : 14;
    block(15,.35,13,0xdac198,x,.1,z);
    block(8,2.6,5,teams[i]!,x,1.53,z);
    const roof = prop(new T.ConeGeometry(5.7,2.3,4),0xa15e46,x,3.93,z);
    roof.rotation.y=Math.PI/4; roof.scale.z=.76;
    block(1.5,2,.18,0x416e63,x,1.27,z+2.52);
    block(1.4,1,.18,0xece1ba,x+2.4,1.9,z+2.52);
    for(let p=0;p<6;p++) block(.23,1,.24,0xf1d8a2,x-6+p*2,.7,z-5.6);
    block(10.4,.16,.2,0xeed5a0,x-1,.83,z-5.6);
  }
  for(let i=0;i<32;i++) {
    const angle = i*2.4, r = 25+(i%7)*2;
    const x = Math.sin(angle)*r, z = Math.cos(angle)*r;
    disk(.32,3.2,0x876448,x,1.6,z);
    const crown = prop(new T.IcosahedronGeometry(2+i%3*.25,0),i%2 ? 0x739857 : 0x608f6b,x,3.65,z);
    crown.scale.y=1.25;
  }
  return scene;
}

