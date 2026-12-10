// Guardarropa, emotes, logros y fichas (ODD-06). Maqueta aprobada: knowledge-base/entrega/ODD-06-mockups/.
// Lo comparten el cliente (guardarropa, muñeco, perfil) y el servidor (valida lo que se pone y detecta logros).

export const SLOTS = [{"id":"cabeza","name":"Cabeza"},{"id":"cara","name":"Cara"},{"id":"cuello","name":"Cuello y pecho"},{"id":"espalda","name":"Espalda"},{"id":"mano","name":"En la mano"},{"id":"pies","name":"Calzado"}] as const;
export type SlotId = "cabeza" | "cara" | "cuello" | "espalda" | "mano" | "pies";
export type Equipment = Partial<Record<SlotId, string>>;

/** free: viene con todos · price: fichas · achievement: lo da un logro · roulette: sale en la Ruleta del barrio y queda. */
export type Unlock = { free: true } | { price: number } | { achievement: string } | { roulette: string };
export interface WardrobeItem { id: string; slot: SlotId; name: string; color: string; glyph: string; unlock: Unlock }
export interface Emote { id: string; name: string; glyph: string; unlock: Unlock; seconds: number }

export const ITEMS: readonly WardrobeItem[] = [
  {"id":"vincha","slot":"cabeza","name":"Vincha colorada","color":"#c44242","glyph":"🎀","unlock":{"achievement":"debut"}},
  {"id":"galera","slot":"cabeza","name":"Galera de mago","color":"#26222a","glyph":"🎩","unlock":{"roulette":"galera"}},
  {"id":"gorra","slot":"cabeza","name":"Gorra con visera","color":"#2f6fb0","glyph":"🧢","unlock":{"roulette":"gorra"}},
  {"id":"corona","slot":"cabeza","name":"Corona de cartón","color":"#f2c230","glyph":"👑","unlock":{"roulette":"corona"}},
  {"id":"antenitas","slot":"cabeza","name":"Vincha con antenitas","color":"#e8457a","glyph":"🐞","unlock":{"roulette":"antenitas"}},
  {"id":"boina","slot":"cabeza","name":"Boina de domingo","color":"#4a3b33","glyph":"🟤","unlock":{"price":40}},
  {"id":"pompon","slot":"cabeza","name":"Gorro con pompón","color":"#d9534f","glyph":"🧶","unlock":{"price":60}},
  {"id":"paja","slot":"cabeza","name":"Sombrero de paja","color":"#e3c46b","glyph":"👒","unlock":{"price":80}},
  {"id":"bombero","slot":"cabeza","name":"Casco de bombero","color":"#c0392b","glyph":"⛑️","unlock":{"achievement":"apagaincendios"}},
  {"id":"chef","slot":"cabeza","name":"Gorro de chef","color":"#f4f1ea","glyph":"👨‍🍳","unlock":{"achievement":"pizzero"}},
  {"id":"vikingo","slot":"cabeza","name":"Casco vikingo","color":"#9aa3a8","glyph":"🪖","unlock":{"achievement":"vikingo"}},
  {"id":"rulero","slot":"cabeza","name":"Ruleros con red","color":"#e7a6c1","glyph":"🌀","unlock":{"achievement":"habitue"}},
  {"id":"copadorada","slot":"cabeza","name":"Galera dorada","color":"#d4a017","glyph":"🎩","unlock":{"achievement":"coleccionista"}},
  {"id":"lectura","slot":"cara","name":"Anteojos de lectura","color":"#8c5a4a","glyph":"👓","unlock":{"achievement":"debut"}},
  {"id":"lentes","slot":"cara","name":"Lentes de sol","color":"#1d1f26","glyph":"🕶️","unlock":{"roulette":"lentes"}},
  {"id":"manubrio","slot":"cara","name":"Bigote de manubrio","color":"#3b2a22","glyph":"〰️","unlock":{"price":50}},
  {"id":"candado","slot":"cara","name":"Barba candado","color":"#4a3426","glyph":"🧔","unlock":{"price":70}},
  {"id":"parche","slot":"cara","name":"Parche de pirata","color":"#1b1b1b","glyph":"🏴‍☠️","unlock":{"achievement":"doble"}},
  {"id":"antifaz","slot":"cara","name":"Antifaz de ladrón","color":"#222222","glyph":"🥷","unlock":{"achievement":"manoslargas"}},
  {"id":"payaso","slot":"cara","name":"Nariz de payaso","color":"#e53935","glyph":"🔴","unlock":{"achievement":"resbalon"}},
  {"id":"bufanda","slot":"cuello","name":"Bufanda del club","color":"#1f5fa8","glyph":"🧣","unlock":{"price":30}},
  {"id":"mono","slot":"cuello","name":"Moño de fiesta","color":"#b71c1c","glyph":"🎀","unlock":{"price":45}},
  {"id":"tiradores","slot":"cuello","name":"Tiradores","color":"#6d4c41","glyph":"🪢","unlock":{"price":60}},
  {"id":"pijama","slot":"cuello","name":"Pijama a rayas","color":"#f2d594","glyph":"🛌","unlock":{"achievement":"fiel"}},
  {"id":"chaleco","slot":"cuello","name":"Chaleco reflectivo","color":"#c6e03b","glyph":"🦺","unlock":{"achievement":"albanil"}},
  {"id":"delantal","slot":"cuello","name":"Delantal de asador","color":"#7b3f2a","glyph":"🍖","unlock":{"achievement":"casalista"}},
  {"id":"medalla","slot":"cuello","name":"Medalla de campeón","color":"#f5b843","glyph":"🥇","unlock":{"achievement":"arquitecto"}},
  {"id":"mochila","slot":"espalda","name":"Mochila de obra","color":"#5d7a4a","glyph":"🎒","unlock":{"price":40}},
  {"id":"tanque","slot":"espalda","name":"Tanque de agua mini","color":"#2a2a2a","glyph":"🛢️","unlock":{"price":120}},
  {"id":"capa","slot":"espalda","name":"Capa de superhéroe","color":"#c62828","glyph":"🦸","unlock":{"achievement":"primera"}},
  {"id":"alas","slot":"espalda","name":"Alas de cartón","color":"#d7b98e","glyph":"🪽","unlock":{"achievement":"baldosa"}},
  {"id":"tortuga","slot":"espalda","name":"Caparazón de tortuga","color":"#4e7d3a","glyph":"🐢","unlock":{"achievement":"lento"}},
  {"id":"guitarra","slot":"espalda","name":"Guitarra criolla","color":"#a8642c","glyph":"🎸","unlock":{"price":150}},
  {"id":"llave","slot":"mano","name":"Llave inglesa","color":"#8a9399","glyph":"🔧","unlock":{"free":true}},
  {"id":"matamoscas","slot":"mano","name":"Matamoscas","color":"#2e7d32","glyph":"🪰","unlock":{"price":35}},
  {"id":"plumero","slot":"mano","name":"Plumero","color":"#e9a3c0","glyph":"🪶","unlock":{"price":40}},
  {"id":"mate","slot":"mano","name":"Mate con bombilla","color":"#6b8e23","glyph":"🧉","unlock":{"achievement":"cebador"}},
  {"id":"paraguas","slot":"mano","name":"Paraguas","color":"#283593","glyph":"☂️","unlock":{"achievement":"lluvia"}},
  {"id":"globo","slot":"mano","name":"Globo de helio","color":"#ec407a","glyph":"🎈","unlock":{"achievement":"suertudo"}},
  {"id":"trofeo","slot":"mano","name":"Trofeo del barrio","color":"#f5b843","glyph":"🏆","unlock":{"achievement":"arquitecto"}},
  {"id":"burbujas","slot":"mano","name":"Pistola de burbujas","color":"#4fc3f7","glyph":"🫧","unlock":{"achievement":"noqueador"}},
  {"id":"olla","slot":"mano","name":"Tapa de olla de escudo","color":"#b0bec5","glyph":"🛡️","unlock":{"achievement":"blindada"}},
  {"id":"lupa","slot":"mano","name":"Lupa de detective","color":"#8d6e63","glyph":"🔍","unlock":{"achievement":"explorador"}},
  {"id":"rojas","slot":"pies","name":"Zapatillas rojas","color":"#d32f2f","glyph":"👟","unlock":{"price":30}},
  {"id":"ojotas","slot":"pies","name":"Ojotas con medias","color":"#f2f2f2","glyph":"🩴","unlock":{"price":50}},
  {"id":"goma","slot":"pies","name":"Botas de goma","color":"#f9a825","glyph":"🥾","unlock":{"achievement":"lluvia"}},
  {"id":"patines","slot":"pies","name":"Patines","color":"#7e57c2","glyph":"🛼","unlock":{"price":150}},
  {"id":"dorados","slot":"pies","name":"Botines dorados","color":"#ffd54f","glyph":"⚽","unlock":{"achievement":"leyenda"}},
];

export const EMOTES: readonly Emote[] = [
  {"id":"saludar","name":"Saludar","glyph":"👋","unlock":{"free":true},"seconds":2},
  {"id":"aplaudir","name":"Aplaudir","glyph":"👏","unlock":{"free":true},"seconds":2.4},
  {"id":"festejar","name":"Festejar","glyph":"🙌","unlock":{"free":true},"seconds":2.4},
  {"id":"pulgar","name":"¡Joya!","glyph":"👍","unlock":{"free":true},"seconds":1.6},
  {"id":"cumbia","name":"Paso de cumbia","glyph":"💃","unlock":{"achievement":"fiel"},"seconds":4.8},
  {"id":"brindis","name":"Brindis con mate","glyph":"🧉","unlock":{"achievement":"cebador"},"seconds":3},
  {"id":"ganador","name":"Baile del ganador","glyph":"🕺","unlock":{"achievement":"arquitecto"},"seconds":4.8},
  {"id":"siesta","name":"Siesta en el piso","glyph":"😴","unlock":{"achievement":"fiaca"},"seconds":6},
  {"id":"robot","name":"Baile del robot","glyph":"🤖","unlock":{"price":90},"seconds":4.8},
  {"id":"mareo","name":"Me mareé","glyph":"😵","unlock":{"price":60},"seconds":3.2},
];
/** Cuántos emotes entran en la rueda de la tecla B. */
export const WHEEL_SIZE = 8;

/** Contadores que manda el servidor y acumula el perfil del navegador. */
export type Stat = "matches" | "wins" | "lastPlaces" | "deliveries" | "housesDone" | "firstDone" | "sabotages" | "pizzas" | "thefts"
  | "knockouts" | "doubleTaser" | "repairs" | "fortress" | "slips" | "knockedOut" | "rain" | "spins" | "taserWon";
/** Colecciones: se cuentan los distintos (secretos encontrados, accesorios ganados en la ruleta). */
export type SetStat = "eggs" | "cosmetics";
/** Lo que el servidor le avisa a un vecino: sumá a un contador, agregá a una colección o terminó la partida en tal puesto. */
export type Feat = { stat: Stat } | { set: SetStat; id: string } | { place: number; of: number };

export interface Achievement { id: string; group: string; name: string; text: string; goal: number; reward: number; stat?: Stat; set?: SetStat; needs?: string }
export const ACHIEVEMENTS: readonly Achievement[] = [
  {"id":"debut","group":"Trayectoria","name":"Debut en el barrio","text":"Jugá tu primera partida","goal":1,"reward":10,"stat":"matches"},
  {"id":"fiel","group":"Trayectoria","name":"Vecino fiel","text":"Jugá 3 partidas","goal":3,"reward":15,"stat":"matches"},
  {"id":"habitue","group":"Trayectoria","name":"Habitué de la rotonda","text":"Jugá 10 partidas","goal":10,"reward":30,"stat":"matches"},
  {"id":"lento","group":"Trayectoria","name":"Lento pero seguro","text":"Terminá último 5 veces","goal":5,"reward":20,"stat":"lastPlaces"},
  {"id":"primerladrillo","group":"Obra","name":"Primer ladrillo","text":"Entregá un material en tu obra","goal":1,"reward":5,"stat":"deliveries"},
  {"id":"albanil","group":"Obra","name":"Albañil de ley","text":"Entregá 50 materiales","goal":50,"reward":25,"stat":"deliveries"},
  {"id":"casalista","group":"Obra","name":"Casa lista","text":"Terminá la base de tu casa","goal":1,"reward":15,"stat":"housesDone"},
  {"id":"primera","group":"Obra","name":"Primera en terminar","text":"Terminá tu casa antes que nadie","goal":1,"reward":25,"stat":"firstDone"},
  {"id":"arquitecto","group":"Obra","name":"Arquitecto del año","text":"Ganá una partida","goal":1,"reward":30,"stat":"wins"},
  {"id":"vikingo","group":"Obra","name":"Conquistador","text":"Ganá 5 partidas","goal":5,"reward":50,"stat":"wins"},
  {"id":"leyenda","group":"Obra","name":"Leyenda de la rotonda","text":"Ganá 10 partidas","goal":10,"reward":100,"stat":"wins"},
  {"id":"travesura","group":"Picardía","name":"Primera travesura","text":"Usá un sabotaje en una casa rival","goal":1,"reward":5,"stat":"sabotages"},
  {"id":"pizzero","group":"Picardía","name":"Delivery infinito","text":"Mandá 40 pizzas 3 veces","goal":3,"reward":20,"stat":"pizzas"},
  {"id":"manoslargas","group":"Picardía","name":"Manos largas","text":"Hacé un Robo a mano 3 veces","goal":3,"reward":20,"stat":"thefts"},
  {"id":"noqueador","group":"Picardía","name":"Noqueador","text":"Dejá inconsciente a otro vecino con el taser","goal":1,"reward":25,"stat":"knockouts"},
  {"id":"doble","group":"Picardía","name":"Doble descarga","text":"Acertá los dos tiros del taser en una partida","goal":1,"reward":35,"stat":"doubleTaser"},
  {"id":"apagaincendios","group":"Defensa","name":"Apagaincendios","text":"Arreglá 10 sabotajes","goal":10,"reward":20,"stat":"repairs"},
  {"id":"blindada","group":"Defensa","name":"Casa blindada","text":"Poné 3 defensas en una partida","goal":1,"reward":20,"stat":"fortress"},
  {"id":"resbalon","group":"Defensa","name":"Resbalón histórico","text":"Pisá 5 cáscaras de banana","goal":5,"reward":10,"stat":"slips"},
  {"id":"fiaca","group":"Defensa","name":"Fiaca","text":"Caete o quedá inconsciente 3 veces","goal":3,"reward":10,"stat":"knockedOut"},
  {"id":"cebador","group":"Barrio","name":"Cebador oficial","text":"Encontrá el mate del banco","goal":1,"reward":10,"set":"eggs","needs":"mate"},
  {"id":"explorador","group":"Barrio","name":"Explorador","text":"Encontrá 4 secretos del barrio","goal":4,"reward":20,"set":"eggs"},
  {"id":"baldosa","group":"Barrio","name":"Conocés cada baldosa","text":"Encontrá los 8 secretos","goal":8,"reward":50,"set":"eggs"},
  {"id":"lluvia","group":"Barrio","name":"Bajo la lluvia","text":"Seguí trabajando durante un chaparrón","goal":1,"reward":10,"stat":"rain"},
  {"id":"primeratirada","group":"Timba","name":"Primera tirada","text":"Girá la Ruleta del barrio","goal":1,"reward":5,"stat":"spins"},
  {"id":"suertudo","group":"Timba","name":"Suertudo","text":"Ganá el taser en la ruleta","goal":1,"reward":25,"stat":"taserWon"},
  {"id":"coleccionista","group":"Timba","name":"Coleccionista","text":"Conseguí 3 accesorios de la ruleta","goal":3,"reward":30,"set":"cosmetics"},
];

/** Fichas por partida: base más el puesto en la tasación (1.º a 4.º); los logros suman aparte. */
export const MATCH_COINS = {"base":10,"place":[25,15,10,5]} as const;

export const itemById = (id: string) => ITEMS.find(item => item.id === id);
export const emoteById = (id: string) => EMOTES.find(emote => emote.id === id);
export const DEFAULT_WHEEL: readonly string[] = EMOTES.filter(e => "free" in e.unlock).map(e => e.id);

/** Lo que se pone un vecino, limpio: solo prendas que existen y en su lugar. El servidor no ve el perfil (no hay cuentas). */
export function cleanEquipment(raw: unknown): Equipment {
  const out: Equipment = {};
  if (!raw || typeof raw !== "object") return out;
  for (const slot of SLOTS) {
    const id = (raw as Record<string, unknown>)[slot.id];
    if (typeof id === "string" && itemById(id)?.slot === slot.id) out[slot.id] = id;
  }
  return out;
}
