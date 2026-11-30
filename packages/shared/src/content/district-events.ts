export const districtEvents = [
  {id:"blackout",label:"Corte general de luz",seconds:10,author:"Don Tito",message:"La térmica del barrio acaba de pedir vacaciones."},
  {id:"rain",label:"Chaparrón de verano",seconds:14,author:"Rulo",message:"Tapen la mezcla. Está lloviendo justo en las entregas."},
  {id:"dog",label:"Perro suelto",seconds:18,author:"Doña Porota",message:"Chorizo salió con ganas de llevarse algo."},
  {id:"assembly",label:"Asamblea de consorcio",seconds:18,author:"Doña Porota",message:"En la plaza se paga el viático por venir a discutir."},
  {id:"truck",label:"Camión volcado",seconds:15,author:"Rulo",message:"Se desparramó una entrega al costado del camión."},
  {id:"sale",label:"Oferta relámpago",seconds:18,author:"Don Tito",message:"Hay reintegro en la caja. Uno por vecino, que esto no es beneficencia."},
  {id:"pigeons",label:"Invasión de palomas",seconds:12,author:"Vecinos Unidos",message:"¡Agachate! Las palomas salieron todas juntas de la rotonda."},
  {id:"zonda",label:"Viento zonda",seconds:12,author:"Inspector Gutiérrez",message:"Sujeten los cacharros. Viene una ráfaga."},
  {id:"icecream",label:"¡Llegó el heladero!",seconds:15,author:"Heladero",message:"¡Helado, helado! Rulo reparte el vuelto junto al camión."},
  {id:"sharpener",label:"Pasa el afilador",seconds:15,author:"Afilador",message:"¡Afilado de cuchara! Rulo recibe herramientas."},
  {id:"gas",label:"Vendedor de garrafas",seconds:15,author:"Garrafas",message:"¡Garrafa social! Rulo tiene un vale por casa."},
  {id:"raffle",label:"Rifa de la plaza",seconds:16,author:"Doña Porota",message:"Vení a buscar el premio de la rifa. El talonario lo tengo yo."},
  {id:"siesta",label:"La hora de la siesta",seconds:15,author:"Inspector Gutiérrez",message:"Baja el quilombo si dejan dormir al barrio."},
  {id:"delivery",label:"Entrega del corralón",seconds:16,author:"Rulo",message:"Toquen bocina en el camión para desviar la próxima entrega."},
  {id:"street-party",label:"Bailongo en la esquina",seconds:17,author:"Vecinos Unidos",message:"Pasá a bailar con Porota. El paso correcto viene con viático."},
] as const;
export type DistrictEventId=typeof districtEvents[number]["id"];
export const eventInterval=26;
