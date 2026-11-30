export const characters=[
  {name:"Walter",role:"Maestro mayor de obras autoproclamado",skin:"#da946c",hair:"#432c25",greet:"Está a nivel. El barrio está torcido.",cry:"¡Mi plomada!",laugh:"Je, quedó firme.",gesture:6},
  {name:"Marce",role:"Profe de yoga",skin:"#cc8b6c",hair:"#512735",greet:"Soltá el aire y también mi taladro.",cry:"¡Mi centro!",laugh:"Respirá, vecino.",gesture:3},
  {name:"Kevin",role:"Influencer de la obra",skin:"#b57754",hair:"#2c2330",greet:"Esperá que enfoco el derrumbe.",cry:"¡Estaba en vivo!",laugh:"Esto va sin filtro.",gesture:1},
  {name:"La Tota",role:"Jubilada de guardia en la vereda",skin:"#e1aa88",hair:"#c3c4ba",greet:"Ya barrí acá dos veces.",cry:"¡Mis ruleros!",laugh:"Venite que te explico.",gesture:4},
  {name:"Nico",role:"Programador en casa",skin:"#e3ad93",hair:"#553a33",greet:"En mi parcela andaba.",cry:"¡No guardé!",laugh:"Se arregló solo.",gesture:5},
  {name:"Ramón",role:"Asador oficial",skin:"#ab7053",hair:"#453331",greet:"Con dos brasitas esto seca.",cry:"¡La tira!",laugh:"Se dio vuelta solo.",gesture:6},
  {name:"Yani",role:"Veterinaria con loro indiscreto",skin:"#c48365",hair:"#573122",greet:"Si lo escuchó el loro, ya es público.",cry:"¡Soltá ese cable!",laugh:"Yo tampoco le enseñé eso.",gesture:2},
  {name:"Brian",role:"Vecino de la moto",skin:"#cc8f70",hair:"#262b31",greet:"Le bajé el ruido. Un poquito.",cry:"¡El casco!",laugh:"Ni arrancó y ya se quejan.",gesture:1},
] as const;
export function characterIndex(value:unknown) {
  return typeof value==="number" && Number.isInteger(value) && value>=0 && value<characters.length?value:0;
}
