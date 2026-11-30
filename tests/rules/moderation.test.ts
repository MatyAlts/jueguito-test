import {expect,it} from "vitest";
import {neighborName,RemovalVotes} from "../../packages/shared/src/neighbors";

it("accepts a majority of distinct active voters and expires earlier votes",()=>{
  const votes=new RemovalVotes(),room=["a","b","c","d"];
  expect(votes.cast("d","d",room,1)).toBeUndefined();
  expect(votes.cast("a","d",room,1)?.passed).toBe(false);
  expect(votes.cast("a","d",room,2)).toBeUndefined();
  expect(votes.cast("b","d",room,65)?.count).toBe(1);
  expect(votes.cast("c","d",room,66)?.count).toBe(2);
  expect(votes.cast("a","d",room,67)?.passed).toBe(true);
  expect(neighborName("La Tota")).toBe("La Tota");
  expect(neighborName("Forro")).toBe("Vecino");
});
