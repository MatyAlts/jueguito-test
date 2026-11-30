import type { HouseState, MatchState } from "./protocol";
import { additions, BASE_COMPLETE, building as b, combinations, furnishings, nextBaseStage, rooms, styles } from "./content/building";

export { BASE_COMPLETE };
type Room = typeof rooms[number];
type Furnishing = typeof furnishings[number]["id"];
type Addition = typeof additions[number]["id"];
type Choice = { room?: Room; furnishing?: Furnishing; addition?: Addition; style?: number };

export interface Assessment {
  construction: number; rooms: number; furniture: number; style: number; expansions: number;
  secrets: number; damage: number; fines: number; inauguration: number;
}
export interface MatchHouse extends HouseState {
  furniture: Array<{ id: Furnishing; style: number }>;
  expansions: Addition[];
  appraisal: Assessment;
  inaugurated: boolean;
}
type LiveMatch = Omit<MatchState, "houses"> & { houses: MatchHouse[] };

function assess(h: MatchHouse) {
  const owned = new Set(h.furniture.filter(piece => piece.style === h.style).map(piece => piece.id));
  const lines: Assessment = {
    construction: Math.min(h.built, BASE_COMPLETE) * b.installationValue,
    rooms: h.rooms.length * b.roomValue,
    furniture: h.furniture.reduce((sum, piece) => sum + furnishings.find(item => item.id === piece.id)!.value, 0),
    style: combinations.filter(combo => combo.every(piece => owned.has(piece))).length * b.combinationValue,
    expansions: h.expansions.reduce((sum, id) => sum + additions.find(item => item.id === id)!.value, 0),
    secrets: h.secrets * b.secretValue, damage: -h.damage * b.damagePenalty, fines: -h.fines,
    inauguration: h.inaugurated ? b.partyBonus : 0,
  };
  h.appraisal = lines;
  h.score = Object.values(lines).reduce((sum, value) => sum + value, 0);
}

function makeHouse(team: number): MatchHouse {
  const h: MatchHouse = {
    team, money: b.initialMoney, built: 0, power: false, water: false, door: false, guests: 0,
    score: 0, damage: 0, fines: 0, secrets: 0, style: team % styles.length, rooms: [],
    furniture: [], expansions: [], inaugurated: false,
    appraisal: { construction: 0, rooms: 0, furniture: 0, style: 0, expansions: 0,
      secrets: 0, damage: 0, fines: 0, inauguration: 0 },
  };
  return h;
}

function shuffledTeams(seed: number) {
  const teams = [0, 1, 2, 3];
  let state = seed >>> 0;
  for (let i = teams.length - 1; i > 0; i--) {
    state = (state + 0x6d2b79f5) >>> 0;
    let bits = Math.imul(state ^ (state >>> 15), 1 | state);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), 61 | bits);
    const pick = Math.floor((((bits ^ (bits >>> 14)) >>> 0) / 4294967296) * (i + 1));
    [teams[i], teams[pick]] = [teams[pick], teams[i]];
  }
  return teams;
}

export class MatchEngine {
  readonly state: LiveMatch;
  readonly #scale: number;
  readonly #tieOrder: number[];
  #guestDeparted = 0;

  constructor(seed: number, short: boolean, round: number) {
    const duration = short ? b.shortSeconds : b.standardSeconds;
    this.#scale = duration / b.standardSeconds;
    this.#tieOrder = shuffledTeams(seed ^ Math.imul(round, 2654435761));
    this.state = {
      phase: "morning", elapsed: 0, duration, houses: [0, 1, 2, 3].map(makeHouse), winner: null,
      party: null, round, headline: "¡Arranca la obra! Alcanzá un material al plano de tu parcela.",
    };
  }

  reassess(team:number) {
    const h=this.state.houses[team];
    if(h && this.state.phase!=="appraisal") assess(h);
  }

  contribute(team: number, choice: Choice = {}): boolean {
    const h = this.state.houses[team];
    if (!h || this.state.phase === "appraisal") return false;
    if (choice.style !== undefined && (!Number.isInteger(choice.style) || !styles[choice.style])) return false;
    const stage = nextBaseStage(h.built);
    let label: string;
    if (stage) {
      if (choice.room || choice.furnishing || choice.addition) return false;
      if (stage.id === "power") h.power = true;
      if (stage.id === "water") h.water = true;
      if (stage.id === "door") h.door = true;
      label = stage.name;
    } else {
      const room = choice.room ?? (!choice.furnishing && !choice.addition ? rooms.find(id => !h.rooms.includes(id)) : undefined);
      const furnish = choice.furnishing ?? (!room && !choice.addition && h.furniture.length < furnishings.length
        ? furnishings[h.furniture.length].id : undefined);
      const add = choice.addition ?? (!room && !furnish ? additions.find(item => !h.expansions.includes(item.id))?.id : undefined);
      if (room) {
        if (!rooms.includes(room) || h.rooms.includes(room)) return false;
        h.rooms.push(room);
        label = room;
      } else if (furnish) {
        const item = furnishings.find(p => p.id === furnish);
        if (!item || h.furniture.length >= b.maxDecorations || h.money < item.cost) return false;
        h.money -= item.cost;
        h.furniture.push({ id: item.id, style: choice.style ?? h.style });
        label = item.name;
      } else {
        const item = additions.find(p => p.id === add);
        if (!item || h.expansions.includes(item.id) || h.money < item.cost) return false;
        h.money -= item.cost;
        h.expansions.push(item.id);
        label = item.id;
      }
    }
    if (choice.style !== undefined && !choice.furnishing) h.style = choice.style;
    h.built++;
    h.money += b.deliveryPay;
    assess(h);
    this.state.headline = `Parcela ${team + 1}: ${label}. ¡Eso ya parece una casa!`;
    return true;
  }

  ring(team: number): boolean {
    const s = this.state;
    const h = s.houses[team];
    if (!h || h.built < BASE_COMPLETE || s.phase === "appraisal" || s.party
      || s.elapsed < b.earliestBell * this.#scale || s.elapsed + b.partySeconds * this.#scale > s.duration) return false;
    s.party = { team, ends: s.elapsed + b.partySeconds * this.#scale };
    this.#guestDeparted = s.elapsed;
    s.guest = {team,position:{x:0,y:0,z:3.5},yaw:0,inside:false};
    h.guests=0;
    s.headline = `¡Fiesta en la parcela ${team + 1}! Ya sale el primer invitado.`;
    return true;
  }

  advance(seconds: number): void {
    const s = this.state;
    if (!Number.isFinite(seconds) || seconds <= 0 || s.phase === "appraisal") return;
    const until = Math.min(s.duration, s.elapsed + seconds);
    const party = s.party;
    if (party) {
      const h = s.houses[party.team];
      const guest=s.guest!;
      const x=party.team%2 ? 15 : -15, z=party.team<2 ? -14 : 14;
      const path=[[0,3.5],[Math.sign(x)*7,3.5],[Math.sign(x)*7,z+4],[x,z+4],[x,z+.7]];
      const lengths=path.slice(1).map((p,i)=>Math.hypot(p[0]-path[i][0],p[1]-path[i][1]));
      const total=lengths.reduce((a,b)=>a+b,0);
      let remaining=total*Math.min(1,(until-this.#guestDeparted)/(b.guestTravelSeconds*this.#scale));
      if(!h.door && !guest.inside) remaining=Math.min(remaining,total-lengths[3]);
      for(let i=0;i<lengths.length;i++) {
        if(remaining>lengths[i] && i<lengths.length-1){remaining-=lengths[i];continue;}
        const t=Math.min(1,remaining/lengths[i]), dx=path[i+1][0]-path[i][0],dz=path[i+1][1]-path[i][1];
        guest.position={x:path[i][0]+dx*t,y:0,z:path[i][1]+dz*t};
        guest.yaw=Math.atan2(-dx,-dz);
        break;
      }
      const inside=Math.abs(guest.position.x-x)<3.8 && Math.abs(guest.position.z-z)<2.3;
      if(inside && !guest.inside) h.guests++;
      guest.inside=inside;
      if (until >= party.ends) {
        s.party = null;
        if (h.power && h.water && h.door && guest.inside && h.guests > 0 && party.ends >= b.earliestVictory * this.#scale) {
          h.inaugurated = true;
          s.elapsed = party.ends;
          this.#finish();
          return;
        }
        s.headline = `Se pinchó la fiesta en la parcela ${h.team + 1}. ¡Todavía hay partido!`;
      }
    }
    s.elapsed = until;
    if (until === s.duration) this.#finish();
    else if (until >= b.nightAt * this.#scale) s.phase = "night";
    else if (until >= b.afternoonAt * this.#scale) s.phase = "afternoon";
  }

  #finish() {
    const s = this.state;
    s.houses.forEach(assess);
    const winner = this.#tieOrder.reduce((leader, candidate) =>
      s.houses[candidate].score > s.houses[leader].score ? candidate : leader);
    s.winner = winner;
    s.phase = "appraisal";
    s.headline = `Ganó la parcela ${winner + 1} con ${s.houses[winner].score} puntos. ¡Firmá acá que se enfría el mate!`;
  }
}


