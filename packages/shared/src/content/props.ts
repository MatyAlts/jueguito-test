export const neighborhoodItems = {
  megaphone:{name:"megáfono",heavy:false,x:3.9,z:5,w:.38,h:.32,d:.55},
  walkie:{name:"walkie de la pareja",heavy:false,x:-3.9,z:5,w:.23,h:.4,d:.16},
  beam:{name:"viga",heavy:true,x:-15,z:14,w:2.4,h:.28,d:.33},
  fridge:{name:"heladera",heavy:true,x:15,z:-14,w:.86,h:1.65,d:.78},
  toilet:{name:"inodoro",heavy:true,x:-16,z:-14,w:.68,h:.76,d:.85},
  sofa:{name:"sillón",heavy:true,x:16,z:14,w:1.7,h:.84,d:.8},
  trolley:{name:"changuito",heavy:false,x:3.6,z:3.4,w:.75,h:.85,d:1.1},
  wheelbarrow:{name:"carretilla",heavy:false,x:-10,z:15,w:.8,h:.68,d:1.25},
  bicycle:{name:"bicicleta",heavy:false,x:24,z:10,w:.42,h:.9,d:1.5},
  mower:{name:"cortadora",heavy:false,x:-26,z:12,w:.7,h:.55,d:1.05},
} as const;
export type NeighborhoodItem=keyof typeof neighborhoodItems;

