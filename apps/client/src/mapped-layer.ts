import type {Object3D} from "three";
import {NeighborhoodLayout} from "../../../packages/shared/src/layout";
import type {MapPiece} from "../../../packages/shared/src/workshop";
const canonical=new NeighborhoodLayout();
export const defaultLayout=()=>canonical;
export function placeLayer(root:Object3D,piece:MapPiece,lift=0) {
  root.position.set(piece.x,lift*piece.scale,piece.z);
  root.rotation.y=piece.rotation*Math.PI/2;
  root.scale.setScalar(piece.scale);
}
