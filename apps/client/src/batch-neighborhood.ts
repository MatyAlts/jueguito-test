import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// All opaque neighborhood props share the same lighting model. Bake their
// transforms and colors once; signs keep their individually textured materials.
export function batchNeighborhood(scene:T.Object3D) {
  const parts:T.BufferGeometry[]=[];
  const originals:T.Mesh[]=[];
  const materials=new Set<T.Material>();
  for (const child of scene.children) {
    if (!(child instanceof T.Mesh) || !(child.material instanceof T.MeshStandardMaterial) || child.material.map) continue;
    child.updateMatrix();
    const geometry=child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    geometry.applyMatrix4(child.matrix);
    geometry.deleteAttribute("uv");
    const count=geometry.getAttribute("position").count;
    const colors=new Float32Array(count*3);
    for(let i=0;i<count;i++) child.material.color.toArray(colors,i*3);
    geometry.setAttribute("color",new T.BufferAttribute(colors,3));
    parts.push(geometry);originals.push(child);materials.add(child.material);
  }
  const geometry=mergeGeometries(parts);
  for(const part of parts) part.dispose();
  if(!geometry) throw Error("Neighborhood geometry could not be combined");
  for(const mesh of originals) {scene.remove(mesh);mesh.geometry.dispose();}
  for(const material of materials) material.dispose();
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));
  mesh.name="Barrio"; scene.add(mesh);
}
