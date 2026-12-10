import {NeighborhoodLayout} from "../../../packages/shared/src/layout";
import {catalogueScenery,transformFixture} from "./workshop/scenery";
﻿import { supplyDock } from "../../../packages/shared/src/content/docks";
import {mapHalf} from "../../../packages/shared/src/content/bounds";
import {benchSpots,dockYard,lampSpots} from "../../../packages/shared/src/content/street";
import {addDockYard,addPerimeter,addTree,addStreetLamp,addBench} from "./outdoors";
import {addYardRoute} from "./yard-route";
import {addStreetDetails} from "./district/scenery";
import { batchNeighborhood } from "./batch-neighborhood";
import * as T from "three";
import {plotCenter,treeSpots} from "../../../packages/shared/src/content/plots";
import {houseColors,houseNames} from "./plots";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function createNeighborhood(layout=new NeighborhoodLayout()) {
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
  function sign(label: string, width: number, height: number, x: number,y: number,z: number, turn = 0) {
    const canvas = document.createElement("canvas");
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#245e51"; ctx.fillRect(0,0,512,128);
    ctx.fillStyle = "#fff2c8"; ctx.font = "bold 77px Georgia"; ctx.textAlign = "center";
    ctx.fillText(label,256,89,485);
    const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(new T.PlaneGeometry(width,height), new T.MeshBasicMaterial({map:texture}));
    mesh.position.set(x,y,z); mesh.rotation.y = turn; scene.add(mesh);
  }
  block(mapHalf*2+60,.3,mapHalf*2+60,0x93b57c,0,-.33,0);
  block(mapHalf*2+6,.18,7,0xb6a095,0,-.08,0);
  block(7,.19,mapHalf*2+6,0xb6a095,0,-.07,0);
  disk(12,.08,0xb6a095,0,-.03,0);
  disk(8,.08,0xe1c9a0,0,-.01,0);
  disk(7.3,.08,0x98b36f,0,.01,0);
  const shopStart=scene.children.length;
  // ODD-06: el súper creció 3 m hacia el fondo (11 × 10,5 m adentro).
  block(11,.12,10.5,0xd4c5a7,0,.08,-2.75);
  block(11,3.75,.22,0xdfad67,0,1.95,-8);
  for (const side of [-1,1]) {
    block(.22,3.75,10.5,0xe2b875,side*5.5,1.95,-2.75);
    block(4.23,3.75,.22,0xe9bc75,side*3.39,1.95,2.5);
    block(2.7,1.45,.12,0x69a79c,side*3.39,2,2.67);
    block(.1,2.8,.2,0x266656,side*1.28,1.55,2.64);
  }
  block(2.55,.83,.22,0xe9bc75,0,3.42,2.5);
  for (let i=0;i<12;i++) {
    const stripe=block(.92,.18,1.25,i%2?0xf8e5bb:0xd56b45,-5.06+i*.92,3.18,2.98);
    stripe.rotation.x=.22;
  }
  sign("Súper Tito",6.7,1.12,0,4.13,2.78);
  sign("ABIERTO",1.15,.32,1.88,2.12,2.72);
  transformFixture(scene.children.slice(shopStart),layout.shop);
  for (const side of [-1,1]) {
    for (let i=0;i<6;i++) {
      block(.48,.03,2,0xf3dfb8,side*(10+i*.82),.09,0);
      block(2,.03,.48,0xf3dfb8,0,.10,side*(10+i*.82));
    }
  }
  for (const {x,z} of lampSpots) addStreetLamp(prop,x,z);
  for (const {x,z} of benchSpots) addBench(prop,x,z);
  for (let i=0;i<4;i++) {
    const {x,z}=plotCenter(i);
    const plotStart=scene.children.length;
    block(15,.06,13,0xcdb089,x,0,z);
    for(let j=0;j<22;j++)block(.18+j%3*.09,.03,.14+j%2*.08,j%2?0xb99b73:0xdcc7a2,x-6.8+(j*3.7)%13.6,.035,z-6+(j*5.3)%12);
    transformFixture(scene.children.slice(plotStart),layout.plot(i),x,z);
    const dockStart=scene.children.length;
    const {x:depotX,z:depotZ}=supplyDock(i);
    const color=houseColors[i],name="Corralón "+houseNames[i];
    const {middle,half,back}=dockYard(i),cx=depotX+middle,backZ=depotZ+back;
    addDockYard(prop,block,color,cx,depotZ,half,backZ);
    sign(name,half*2-.7,.72,cx,3.05,backZ+.08);
    sign(name,half*2-.7,.72,cx,3.05,backZ-.08,Math.PI);
    const dock=layout.map?.pieces.find(p=>p.kind==="depot"&&p.team===i);
    if(dock)transformFixture(scene.children.slice(dockStart),dock,depotX,depotZ);
    const fenceStart=scene.children.length;
    for(let p=0;p<6;p++) block(.23,1,.24,0xf1d8a2,x-6+p*2,.7,z-5.6);
    block(10.4,.16,.2,0xeed5a0,x-1,.83,z-5.6);
    transformFixture(scene.children.slice(fenceStart),layout.plot(i),x,z);
  }
  for(const [i,{x,z}] of treeSpots.entries()) addTree(prop,x,z,i);
  addPerimeter(block,mapHalf);
  addYardRoute(scene);addStreetDetails(scene,layout);
  for(const piece of layout.map?.pieces??[])catalogueScenery(scene,piece);
  batchNeighborhood(scene);
  return scene;
}






