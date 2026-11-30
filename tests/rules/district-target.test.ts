import {expect,it} from "vitest";
import {districtTarget} from "../../packages/shared/src/district-target";
import type {DistrictState} from "../../packages/shared/src/district";

it("selects the nearer visible resident or clue and respects phase, height and occupied hands",()=>{
  const position={x:0,y:0,z:0},actor={position,yaw:0};
  const district:DistrictState={heat:0,event:null,discoveries:{},feed:[],
    clues:[{id:"paper",mystery:"phone",label:"Factura",hint:"Leela",solved:false,position:{x:0,y:0,z:-2}}],
    residents:[{id:"porota",activity:"espía",yaw:0,position:{x:0,y:0,z:-1}}]};
  expect(districtTarget(actor,district,"morning",false)?.kind).toBe("resident");
  district.residents[0].position.z=-2.15;
  expect(districtTarget(actor,district,"morning",false)?.kind).toBe("clue");
  expect(districtTarget(actor,district,"appraisal",false)).toBeUndefined();
  expect(districtTarget(actor,district,"lobby",false)).toBeUndefined();
  expect(districtTarget(actor,district,"morning",true)).toBeUndefined();
  expect(districtTarget({...actor,yaw:Math.PI},district,"morning",false)).toBeUndefined();
  expect(districtTarget({...actor,position:{...position,y:2.1}},district,"morning",false)).toBeUndefined();
});
