import type {Vec3} from "./protocol";
export const socialKinds=["ping","help","material","gesture","cry","laugh"] as const;
export type SocialKind=typeof socialKinds[number];
export interface SocialEvent {
  id:number; kind:SocialKind; actorId:string; name:string; character:number; team:number;
  text:string; target:string; position:Vec3;
}
