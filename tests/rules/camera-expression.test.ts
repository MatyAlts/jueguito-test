import {expect,it} from "vitest";
import type { FaceLandmarkerResult } from "@mediapipe/tasks-vision";
import {cameraExpression} from "../../apps/client/src/camera-expression";

it("uses measured eye direction, brow and jaw, and ignores frames without a face",()=>{
  const categories=["eyeLookOutRight","eyeLookInLeft","eyeLookUpLeft","eyeLookUpRight",
    "browInnerUp","browOuterUpLeft","browOuterUpRight","jawOpen"].map((categoryName,index)=>
    ({categoryName,index,score:.75,displayName:categoryName}));
  const measured: FaceLandmarkerResult={faceLandmarks:[[{x:0,y:0,z:0,visibility:1}]],faceBlendshapes:[{categories,headIndex:0,headName:""}],facialTransformationMatrixes:[]};
  const face=cameraExpression(measured);
  for(const key of ["gazeX","gazeY","brow","mouth"] as const) expect(face?.[key]).toBeCloseTo(.75,1);
  expect(cameraExpression({...measured,faceLandmarks:[]})).toBeUndefined();
  expect(cameraExpression({...measured,faceBlendshapes:[]})).toBeUndefined();
});
