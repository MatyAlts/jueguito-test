import { NeighborhoodLayout } from "./layout.js";
import type { HouseState, MatchState, Vec3 } from "./protocol";
import { additions, BASE_COMPLETE, building as b, combinations, furnishings, nextBaseStage, rooms, styles } from "./content/building";
import { decorValue } from "./content/roulette";
import { defaultMatchOptions, matchClock, type MatchClock, type MatchOptions } from "./content/match-options";

export { BASE_COMPLETE };
type Room = typeof rooms[number];
type Furnishing = typeof furnishings[number]["id"];
type Addition = typeof additions[number]["id"];
type Choice = { room?: Room; furnishing?: Furnishing; addition?: Addition; style?: number };

export interface Assessment {
  construction: number; rooms: number; furniture: number; style: number; expansions: number;
  secrets: number; damage: number; fines: number; inauguration: number; decor: number;
}
export interface MatchHouse extends HouseState {
  decor: string[];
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
    decor: h.decor.length * decorValue,
  };
  h.appraisal = lines;
  h.score = Object.values(lines).reduce((sum, value) => sum + value, 0);
}

function makeHouse(team: number): MatchHouse {
  const h: MatchHouse = {
    team, money: b.initialMoney, built: 0, power: false, water: false, door: false, guests: 0,
    score: 0, damage: 0, fines: 0, secrets: 0, style: team % styles.length, rooms: [],
    furniture: [], expansions: [], inaugurated: false, decor: [],
    appraisal: { construction: 0, rooms: 0, furniture: 0, style: 0, expansions: 0,
      secrets: 0, damage: 0, fines: 0, inauguration: 0, decor: 0 },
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
  readonly #clock: MatchClock;
  readonly #tieOrder: number[];
  #guestDeparted = 0;
  #guestPath:Vec3[]=[];
  #legLengths:number[]=[];

  /** setup: corta (10 min) o estándar (16 min) como siempre, o las opciones de la sala previa (ODD-10). */
  constructor(seed: number, setup: boolean | MatchOptions, round: number,private layout=new NeighborhoodLayout()) {
    const options = typeof setup === "boolean" ? undefined : setup;
    const duration = options ? options.minutes * 60 : setup ? b.shortSeconds : b.standardSeconds;
    this.#scale = duration / b.standardSeconds;
    this.#clock = matchClock(duration, options?.dusk);
    this.#tieOrder = shuffledTeams(seed ^ Math.imul(round, 2654435761));
    this.state = {
      phase: "morning", elapsed: 0, duration, houses: [0, 1, 2, 3].map(makeHouse), winner: null,
      party: null, round, headline: "¡Arranca la obra! Alcanzá un material al plano de tu parcela.",
      options: options ?? { ...defaultMatchOptions, minutes: duration === b.shortSeconds ? 10 : 15 }, clock: this.#clock,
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
      || s.elapsed < this.#clock.bell || s.elapsed + b.partySeconds * this.#scale > s.duration) return false;
    s.party = { team, ends: s.elapsed + b.partySeconds * this.#scale };
    this.#guestDeparted = s.elapsed;
    const start=this.layout.shopPoint({x:0,y:0,z:3.5}),outside=this.layout.site(team),plot=this.layout.plot(team);
    const road=this.layout.custom?this.layout.route(start,outside,s.houses):[
      {x:Math.sign(plot.x)*7,y:0,z:start.z},{x:Math.sign(plot.x)*7,y:0,z:outside.z},outside];
    this.#guestPath=[start,...road,this.layout.piecePoint(plot,{x:0,y:0,z:.7})];
    this.#legLengths=this.#guestPath.slice(1).map((p,i)=>Math.hypot(p.x-this.#guestPath[i].x,p.z-this.#guestPath[i].z));
    s.guest = {team,position:start,yaw:0,inside:false};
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
      const path=this.#guestPath,lengths=this.#legLengths,total=lengths.reduce((a,b)=>a+b,0);
      let remaining=total*Math.min(1,(until-this.#guestDeparted)/(b.guestTravelSeconds*this.#scale));
      if(!h.door && !guest.inside) remaining=Math.min(remaining,total-lengths[lengths.length-1]);
      for(let i=0;i<lengths.length;i++) {
        if(remaining>lengths[i] && i<lengths.length-1){remaining-=lengths[i];continue;}
        const t=Math.min(1,remaining/Math.max(.00001,lengths[i])),dx=path[i+1].x-path[i].x,dz=path[i+1].z-path[i].z;
        guest.position={x:path[i].x+dx*t,y:0,z:path[i].z+dz*t};
        guest.yaw=Math.atan2(-dx,-dz);
        break;
      }
      const local=this.layout.localPoint(this.layout.plot(party.team),guest.position);
      const inside=Math.abs(local.x)<3.8 && Math.abs(local.z)<2.3;
      if(inside && !guest.inside) h.guests++;
      guest.inside=inside;
      if (until >= party.ends) {
        s.party = null;
        if (h.power && h.water && h.door && guest.inside && h.guests > 0 && party.ends >= this.#clock.victory) {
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
    else if (until >= this.#clock.night) s.phase = "night";
    else if (until >= this.#clock.afternoon) s.phase = "afternoon";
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



