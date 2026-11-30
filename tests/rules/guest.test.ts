import {expect,it} from "vitest";
import {MatchEngine,BASE_COMPLETE} from "../../packages/shared/src/match";
it("shows the guest walking from Tito, waiting at the closed door and entering the house",()=>{
  const m=new MatchEngine(24,false,1),h=m.state.houses[2];
  for(let i=0;i<BASE_COMPLETE;i++) m.contribute(2);
  m.advance(540);expect(m.ring(2)).toBe(true);
  const start={...m.state.guest!.position};
  m.advance(12);
  expect(m.state.guest!.position).not.toEqual(start);
  expect(h.guests).toBe(0);
  h.door=false;m.advance(36);
  expect(m.state.guest!.position.z).toBe(18);
  expect(m.state.guest!.inside).toBe(false);
  h.door=true;m.advance(1);
  expect(m.state.guest!.inside).toBe(true);
  expect(h.guests).toBe(1);
});
