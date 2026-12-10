// Catálogo propuesto para ODD-06 (maqueta). Al aprobarse pasa a packages/shared/src/content/wardrobe.ts.
// unlock: {free} | {price: fichas} | {achievement: id} | {roulette: id del premio de la Ruleta del barrio}

(() => {
const SLOTS = [
  { id: "cabeza", name: "Cabeza" },
  { id: "cara", name: "Cara" },
  { id: "cuello", name: "Cuello y pecho" },
  { id: "espalda", name: "Espalda" },
  { id: "mano", name: "En la mano" },
  { id: "pies", name: "Calzado" },
  { id: "emotes", name: "Emotes" },
];

const ITEMS = [
  // Cabeza
  { id: "vincha", slot: "cabeza", name: "Vincha colorada", color: "#c44242", glyph: "🎀", unlock: { achievement: "debut" } },
  { id: "galera", slot: "cabeza", name: "Galera de mago", color: "#26222a", glyph: "🎩", unlock: { roulette: "galera" } },
  { id: "gorra", slot: "cabeza", name: "Gorra con visera", color: "#2f6fb0", glyph: "🧢", unlock: { roulette: "gorra" } },
  { id: "corona", slot: "cabeza", name: "Corona de cartón", color: "#f2c230", glyph: "👑", unlock: { roulette: "corona" } },
  { id: "antenitas", slot: "cabeza", name: "Vincha con antenitas", color: "#e8457a", glyph: "🐞", unlock: { roulette: "antenitas" } },
  { id: "boina", slot: "cabeza", name: "Boina de domingo", color: "#4a3b33", glyph: "🟤", unlock: { price: 40 } },
  { id: "pompon", slot: "cabeza", name: "Gorro con pompón", color: "#d9534f", glyph: "🧶", unlock: { price: 60 } },
  { id: "paja", slot: "cabeza", name: "Sombrero de paja", color: "#e3c46b", glyph: "👒", unlock: { price: 80 } },
  { id: "bombero", slot: "cabeza", name: "Casco de bombero", color: "#c0392b", glyph: "⛑️", unlock: { achievement: "apagaincendios" } },
  { id: "chef", slot: "cabeza", name: "Gorro de chef", color: "#f4f1ea", glyph: "👨‍🍳", unlock: { achievement: "pizzero" } },
  { id: "vikingo", slot: "cabeza", name: "Casco vikingo", color: "#9aa3a8", glyph: "🪖", unlock: { achievement: "vikingo" } },
  { id: "rulero", slot: "cabeza", name: "Ruleros con red", color: "#e7a6c1", glyph: "🌀", unlock: { achievement: "habitue" } },
  { id: "copadorada", slot: "cabeza", name: "Galera dorada", color: "#d4a017", glyph: "🎩", unlock: { achievement: "coleccionista" } },
  // Cara
  { id: "lectura", slot: "cara", name: "Anteojos de lectura", color: "#8c5a4a", glyph: "👓", unlock: { achievement: "debut" } },
  { id: "lentes", slot: "cara", name: "Lentes de sol", color: "#1d1f26", glyph: "🕶️", unlock: { roulette: "lentes" } },
  { id: "manubrio", slot: "cara", name: "Bigote de manubrio", color: "#3b2a22", glyph: "〰️", unlock: { price: 50 } },
  { id: "candado", slot: "cara", name: "Barba candado", color: "#4a3426", glyph: "🧔", unlock: { price: 70 } },
  { id: "parche", slot: "cara", name: "Parche de pirata", color: "#1b1b1b", glyph: "🏴‍☠️", unlock: { achievement: "doble" } },
  { id: "antifaz", slot: "cara", name: "Antifaz de ladrón", color: "#222222", glyph: "🥷", unlock: { achievement: "manoslargas" } },
  { id: "payaso", slot: "cara", name: "Nariz de payaso", color: "#e53935", glyph: "🔴", unlock: { achievement: "resbalon" } },
  // Cuello y pecho
  { id: "bufanda", slot: "cuello", name: "Bufanda del club", color: "#1f5fa8", glyph: "🧣", unlock: { price: 30 } },
  { id: "mono", slot: "cuello", name: "Moño de fiesta", color: "#b71c1c", glyph: "🎀", unlock: { price: 45 } },
  { id: "tiradores", slot: "cuello", name: "Tiradores", color: "#6d4c41", glyph: "🪢", unlock: { price: 60 } },
  { id: "pijama", slot: "cuello", name: "Pijama a rayas", color: "#f2d594", glyph: "🛌", unlock: { achievement: "fiel" } },
  { id: "chaleco", slot: "cuello", name: "Chaleco reflectivo", color: "#c6e03b", glyph: "🦺", unlock: { achievement: "albanil" } },
  { id: "delantal", slot: "cuello", name: "Delantal de asador", color: "#7b3f2a", glyph: "🍖", unlock: { achievement: "casalista" } },
  { id: "medalla", slot: "cuello", name: "Medalla de campeón", color: "#f5b843", glyph: "🥇", unlock: { achievement: "arquitecto" } },
  // Espalda
  { id: "mochila", slot: "espalda", name: "Mochila de obra", color: "#5d7a4a", glyph: "🎒", unlock: { price: 40 } },
  { id: "tanque", slot: "espalda", name: "Tanque de agua mini", color: "#2a2a2a", glyph: "🛢️", unlock: { price: 120 } },
  { id: "capa", slot: "espalda", name: "Capa de superhéroe", color: "#c62828", glyph: "🦸", unlock: { achievement: "primera" } },
  { id: "alas", slot: "espalda", name: "Alas de cartón", color: "#d7b98e", glyph: "🪽", unlock: { achievement: "baldosa" } },
  { id: "tortuga", slot: "espalda", name: "Caparazón de tortuga", color: "#4e7d3a", glyph: "🐢", unlock: { achievement: "lento" } },
  { id: "guitarra", slot: "espalda", name: "Guitarra criolla", color: "#a8642c", glyph: "🎸", unlock: { price: 150 } },
  // En la mano
  { id: "llave", slot: "mano", name: "Llave inglesa", color: "#8a9399", glyph: "🔧", unlock: { free: true } },
  { id: "matamoscas", slot: "mano", name: "Matamoscas", color: "#2e7d32", glyph: "🪰", unlock: { price: 35 } },
  { id: "plumero", slot: "mano", name: "Plumero", color: "#e9a3c0", glyph: "🪶", unlock: { price: 40 } },
  { id: "mate", slot: "mano", name: "Mate con bombilla", color: "#6b8e23", glyph: "🧉", unlock: { achievement: "cebador" } },
  { id: "paraguas", slot: "mano", name: "Paraguas", color: "#283593", glyph: "☂️", unlock: { achievement: "lluvia" } },
  { id: "globo", slot: "mano", name: "Globo de helio", color: "#ec407a", glyph: "🎈", unlock: { achievement: "suertudo" } },
  { id: "trofeo", slot: "mano", name: "Trofeo del barrio", color: "#f5b843", glyph: "🏆", unlock: { achievement: "arquitecto" } },
  { id: "burbujas", slot: "mano", name: "Pistola de burbujas", color: "#4fc3f7", glyph: "🫧", unlock: { achievement: "noqueador" } },
  { id: "olla", slot: "mano", name: "Tapa de olla de escudo", color: "#b0bec5", glyph: "🛡️", unlock: { achievement: "blindada" } },
  { id: "lupa", slot: "mano", name: "Lupa de detective", color: "#8d6e63", glyph: "🔍", unlock: { achievement: "explorador" } },
  // Calzado
  { id: "rojas", slot: "pies", name: "Zapatillas rojas", color: "#d32f2f", glyph: "👟", unlock: { price: 30 } },
  { id: "ojotas", slot: "pies", name: "Ojotas con medias", color: "#f2f2f2", glyph: "🩴", unlock: { price: 50 } },
  { id: "goma", slot: "pies", name: "Botas de goma", color: "#f9a825", glyph: "🥾", unlock: { achievement: "lluvia" } },
  { id: "patines", slot: "pies", name: "Patines", color: "#7e57c2", glyph: "🛼", unlock: { price: 150 } },
  { id: "dorados", slot: "pies", name: "Botines dorados", color: "#ffd54f", glyph: "⚽", unlock: { achievement: "leyenda" } },
];

const EMOTES = [
  { id: "saludar", name: "Saludar", glyph: "👋", unlock: { free: true } },
  { id: "aplaudir", name: "Aplaudir", glyph: "👏", unlock: { free: true } },
  { id: "festejar", name: "Festejar", glyph: "🙌", unlock: { free: true } },
  { id: "pulgar", name: "¡Joya!", glyph: "👍", unlock: { free: true } },
  { id: "cumbia", name: "Paso de cumbia", glyph: "💃", unlock: { achievement: "fiel" } },
  { id: "brindis", name: "Brindis con mate", glyph: "🧉", unlock: { achievement: "cebador" } },
  { id: "ganador", name: "Baile del ganador", glyph: "🕺", unlock: { achievement: "arquitecto" } },
  { id: "siesta", name: "Siesta en el piso", glyph: "😴", unlock: { achievement: "fiaca" } },
  { id: "robot", name: "Baile del robot", glyph: "🤖", unlock: { price: 90 } },
  { id: "mareo", name: "Me mareé", glyph: "😵", unlock: { price: 60 } },
];

// Logros: los detecta el servidor (no el navegador). reward: fichas; los objetos se ven en ITEMS/EMOTES.
const ACHIEVEMENTS = [
  { id: "debut", group: "Trayectoria", name: "Debut en el barrio", text: "Jugá tu primera partida", goal: 1, reward: 10 },
  { id: "fiel", group: "Trayectoria", name: "Vecino fiel", text: "Jugá 3 partidas", goal: 3, reward: 15 },
  { id: "habitue", group: "Trayectoria", name: "Habitué de la rotonda", text: "Jugá 10 partidas", goal: 10, reward: 30 },
  { id: "lento", group: "Trayectoria", name: "Lento pero seguro", text: "Terminá último 5 veces", goal: 5, reward: 20 },
  { id: "primerladrillo", group: "Obra", name: "Primer ladrillo", text: "Entregá un material en tu obra", goal: 1, reward: 5 },
  { id: "albanil", group: "Obra", name: "Albañil de ley", text: "Entregá 50 materiales", goal: 50, reward: 25 },
  { id: "casalista", group: "Obra", name: "Casa lista", text: "Terminá la base de tu casa", goal: 1, reward: 15 },
  { id: "primera", group: "Obra", name: "Primera en terminar", text: "Terminá tu casa antes que nadie", goal: 1, reward: 25 },
  { id: "arquitecto", group: "Obra", name: "Arquitecto del año", text: "Ganá una partida", goal: 1, reward: 30 },
  { id: "vikingo", group: "Obra", name: "Conquistador", text: "Ganá 5 partidas", goal: 5, reward: 50 },
  { id: "leyenda", group: "Obra", name: "Leyenda de la rotonda", text: "Ganá 10 partidas", goal: 10, reward: 100 },
  { id: "travesura", group: "Picardía", name: "Primera travesura", text: "Usá un sabotaje en una casa rival", goal: 1, reward: 5 },
  { id: "pizzero", group: "Picardía", name: "Delivery infinito", text: "Mandá 40 pizzas 3 veces", goal: 3, reward: 20 },
  { id: "manoslargas", group: "Picardía", name: "Manos largas", text: "Hacé un Robo a mano 3 veces", goal: 3, reward: 20 },
  { id: "noqueador", group: "Picardía", name: "Noqueador", text: "Dejá inconsciente a otro vecino con el taser", goal: 1, reward: 25 },
  { id: "doble", group: "Picardía", name: "Doble descarga", text: "Acertá los dos tiros del taser en una partida", goal: 1, reward: 35 },
  { id: "apagaincendios", group: "Defensa", name: "Apagaincendios", text: "Arreglá 10 sabotajes", goal: 10, reward: 20 },
  { id: "blindada", group: "Defensa", name: "Casa blindada", text: "Poné 3 defensas en una partida", goal: 1, reward: 20 },
  { id: "resbalon", group: "Defensa", name: "Resbalón histórico", text: "Pisá 5 cáscaras de banana", goal: 5, reward: 10 },
  { id: "fiaca", group: "Defensa", name: "Fiaca", text: "Quedá inconsciente 3 veces", goal: 3, reward: 10 },
  { id: "cebador", group: "Barrio", name: "Cebador oficial", text: "Encontrá el mate del banco", goal: 1, reward: 10 },
  { id: "explorador", group: "Barrio", name: "Explorador", text: "Encontrá 4 secretos del barrio", goal: 4, reward: 20 },
  { id: "baldosa", group: "Barrio", name: "Conocés cada baldosa", text: "Encontrá los 8 secretos", goal: 8, reward: 50 },
  { id: "lluvia", group: "Barrio", name: "Bajo la lluvia", text: "Seguí trabajando durante un chaparrón", goal: 1, reward: 10 },
  { id: "primeratirada", group: "Timba", name: "Primera tirada", text: "Girá la Ruleta del barrio", goal: 1, reward: 5 },
  { id: "suertudo", group: "Timba", name: "Suertudo", text: "Ganá el taser en la ruleta", goal: 1, reward: 25 },
  { id: "coleccionista", group: "Timba", name: "Coleccionista", text: "Conseguí 3 accesorios de la ruleta", goal: 3, reward: 30 },
];

// Fichas por partida: base + puesto en la tasación (además de las de cada logro).
const MATCH_COINS = { base: 10, place: [25, 15, 10, 5] };

// Estado de ejemplo para la maqueta: un jugador con algunas partidas encima.
const SAMPLE = {
  coins: 85,
  owned: ["llave", "vincha", "lectura", "bufanda", "rojas", "gorra", "lentes", "mochila", "pompon", "saludar", "aplaudir", "festejar", "pulgar", "cumbia"],
  equipped: { cabeza: "pompon", cara: "lentes", cuello: "bufanda", espalda: "mochila", mano: "llave", pies: "rojas" },
  progress: { debut: 1, fiel: 3, habitue: 4, lento: 1, primerladrillo: 1, albanil: 31, casalista: 0, primera: 0, arquitecto: 0, vikingo: 0, leyenda: 0,
    travesura: 1, pizzero: 1, manoslargas: 0, noqueador: 0, doble: 0, apagaincendios: 6, blindada: 0, resbalon: 2, fiaca: 1,
    cebador: 0, explorador: 2, baldosa: 2, lluvia: 0, primeratirada: 1, suertudo: 0, coleccionista: 2 },
  emoteSlots: ["saludar", "aplaudir", "festejar", "pulgar", "cumbia", "brindis", "ganador", "siesta"],
};

// Script clásico (no módulo): abre también con file://.
window.CATALOG = { SLOTS, ITEMS, EMOTES, ACHIEVEMENTS, MATCH_COINS, SAMPLE };
})();
