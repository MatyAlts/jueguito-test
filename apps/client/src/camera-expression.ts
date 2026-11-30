import type { FaceLandmarkerResult } from "@mediapipe/tasks-vision";
import type { Face } from "../../../packages/shared/src/protocol";

export function cameraExpression(result: Pick<FaceLandmarkerResult, "faceLandmarks" | "faceBlendshapes">): Partial<Face> | undefined {
  const categories = result.faceBlendshapes[0]?.categories;
  if (!result.faceLandmarks[0]?.length || !categories?.length) return;
  const weights = new Map(categories.map(c => [c.categoryName, c.score]));
  const score = (name: string) => Math.min(1, Math.max(0, weights.get(name) ?? 0));
  const pair = (a: string, b: string) => (score(a) + score(b)) * .5;
  const quantize = (n: number) => Math.round(Math.min(1, Math.max(-1, n)) * 63) / 63;
  return {
    gazeX: quantize(pair("eyeLookOutRight", "eyeLookInLeft") - pair("eyeLookInRight", "eyeLookOutLeft")),
    gazeY: quantize(pair("eyeLookUpLeft","eyeLookUpRight") - pair("eyeLookDownLeft","eyeLookDownRight")),
    mouth: quantize(score("jawOpen")),
    brow: quantize((score("browInnerUp")+pair("browOuterUpLeft","browOuterUpRight"))*.5-pair("browDownLeft","browDownRight")),
  };
}
