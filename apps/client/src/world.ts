import {NeighborhoodLayout} from "../../../packages/shared/src/layout";
import {catalogueScenery,transformFixture} from "./workshop/scenery";
﻿import { supplyDock } from "../../../packages/shared/src/content/docks";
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
  block(144,.3,144,0x93b57c,0,-.33,0);
  block(98,.18,7,0xb6a095,0,-.08,0);
  block(7,.19,98,0xb6a095,0,-.07,0);
  disk(12,.08,0xb6a095,0,-.03,0);
  disk(8,.08,0xe1c9a0,0,-.01,0);
  disk(7.3,.08,0x98b36f,0,.01,0);
  const shopStart=scene.children.length;
  block(11,.12,7.5,0xd4c5a7,0,.08,-1.25);
  block(11,3.75,.22,0xdfad67,0,1.95,-5);
  for (const side of [-1,1]) {
    block(.22,3.75,7.5,0xe2b875,side*5.5,1.95,-1.25);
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
  for (let i=0;i<4;i++) {
    const {x,z}=plotCenter(i);
    const plotStart=scene.children.length;
    block(15,.35,13,0xdac198,x,.1,z);
    transformFixture(scene.children.slice(plotStart),layout.plot(i),x,z);
    const dockStart=scene.children.length;
    const {x:depotX,z:depotZ}=supplyDock(i);
    // Piso del color de la pareja, a ras para no tapar los paquetes, y cartel alto de dos caras.
    const middle=depotX+(i%2?.65:-.65),color=houseColors[i],name="Corralón "+houseNames[i].split(" ")[0];
    block(4.4,.06,3.2,color,middle,.01,depotZ);
    for(const side of [-1,1]) block(.18,3.4,.18,0x856545,middle+side*2.1,1.7,depotZ-1.5);
    block(4.4,.9,.12,color,middle,3.05,depotZ-1.5);
    sign(name,3.9,.72,middle,3.05,depotZ-1.43);
    sign(name,3.9,.72,middle,3.05,depotZ-1.57,Math.PI);
    const dock=layout.map?.pieces.find(p=>p.kind==="depot"&&p.team===i);
    if(dock)transformFixture(scene.children.slice(dockStart),dock,depotX,depotZ);
    const fenceStart=scene.children.length;
    for(let p=0;p<6;p++) block(.23,1,.24,0xf1d8a2,x-6+p*2,.7,z-5.6);
    block(10.4,.16,.2,0xeed5a0,x-1,.83,z-5.6);
    transformFixture(scene.children.slice(fenceStart),layout.plot(i),x,z);
  }
  for(const [i,{x,z}] of treeSpots.entries()) {
    disk(.32,3.2,0x876448,x,1.6,z);
    const crown = prop(new T.IcosahedronGeometry(2+i%3*.25,0),i%2 ? 0x739857 : 0x608f6b,x,3.65,z);
    crown.scale.y=1.25;
  }
  addYardRoute(scene);addStreetDetails(scene,layout);
  for(const piece of layout.map?.pieces??[])catalogueScenery(scene,piece);
  batchNeighborhood(scene);
  return scene;
}






