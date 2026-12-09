# ODD-04 · Movilidad, easter eggs, ruleta con premios y taser

- Modo: ODD, confirmado por el usuario el 2026-12-09.
- Maqueta: `Decision: no` (salteada a pedido del usuario solo para este cambio; se usan los tokens aprobados, Revision 1).
- Rama: `odd-04-movilidad-ruleta-taser` (sobre `main` en `368e805`). Sin commit todavía.

## Alcance acordado
1. Movilidad: que no se sienta dura (arranque y frenado graduales) y salto más controlable.
2. Easter eggs repartidos por el mapa oficial.
3. La Ruleta del barrio (antes «Ruleta de fiambres») da plata, productos de la góndola,
   decoración (adornos de casa y accesorios del personaje) o el taser.
4. Taser: deja inconsciente a otro jugador 16 s; 2 usos; después de cada disparo, 90 s de recarga.

## Decisiones
- Aceleración 52 m/s², frenado 68 m/s², control en el aire 20 m/s² (`content/movement.ts`).
  Solo para humanos: los bots conservan el giro instantáneo para no romper sus rutas (`addActor(id,pos,smooth)`).
- Salto: soltar la tecla mientras sube corta la velocidad (×0,45); gravedad extra al caer; ventana de 5 tics
  para un salto apretado justo antes de aterrizar. La altura máxima sigue en ~1,4 m.
- La predicción del cliente ahora recibe la velocidad completa del servidor (antes solo la vertical).
- Cámara: balanceo al caminar y amortiguación al aterrizar (`feel/gait.ts`), apagados con «Reducir sacudidas».
- Ruleta (pesos sobre 100): nada 33, $10 20, $25 8, producto pago 17, adorno 10, accesorio 7, taser 5.
  Si tenés las manos ocupadas, el producto se cambia por la mitad de su precio. Sigue abriendo solo de noche,
  cuesta $5 y comparte el tope de 3 apuestas por pareja.
- Adornos: suman 15 puntos cada uno en una línea nueva de la tasación («Adornos»). Duran la ronda.
- Accesorios: se guardan en el vecino (`ActorState.cosmetic`) y sobreviven a la revancha.
- Taser: tecla F (reasignable), alcance 9 m, ~17° alrededor de la mira, necesita línea de visión,
  no apunta a la propia pareja ni a quien ya está tirado. Un disparo sin blanco no gasta uso.
  El taser dura la ronda.
- Easter eggs (solo mapa oficial, uno por vecino y por ronda): platito volador, fantasma, cofre,
  gato del kiosco (tirada gratis), enanito dorado, mate cebado (salta más 30 s), grafiti (pista) y moneda.

## Archivos
- Compartido: `content/movement.ts`, `content/roulette.ts` (nuevo), `content/easter-eggs.ts` (nuevo),
  `content/shop.ts`, `physics.ts`, `protocol.ts`, `match.ts`.
- Servidor: `shop.ts`, `room.ts` (mensaje `taser`, difusión `zap`).
- Cliente: `extras.ts` (nuevo), `feel/gait.ts` (nuevo), `main.ts`, `prediction.ts`, `avatar.ts`,
  `population.ts`, `store.ts`, `match-view.ts`, `feel/settings.ts`, `index.html`, `ui.css`.
- Pruebas: `tests/rules/roulette-taser.test.ts` (nueva); ajustadas `movement-and-hud`, `carry`, `yard-route`
  (ahora mantienen el salto apretado y miden la velocidad ya lanzada).

- Controles: el cliente mandaba `jump` verdadero en un solo paquete; ahora lo mantiene mientras Espacio
  sigue apretado (`controls.ts`). Sin esto, el salto variable cortaba todos los saltos. El sonido de salto
  suena solo al apretar (`feel/soundscape.ts`).
- `tests/m5/roof-browser.test.ts`: suelta antes las teclas y espera a que el vecino se quede quieto
  (el servidor aplica lo que ya viajó y además el vecino frena de a poco).

## Verificación (2026-12-09)
- typecheck, lint y build: aprobados.
- `tests/rules`: 104/104 (9 pruebas nuevas en `roulette-taser.test.ts`).
- Gates y escenarios de navegador de a un archivo: G5, G10, m4/camera, m5/roof-browser y m7/menu pasan.
  Corridos todos juntos fallan por carga (timeouts), no por lógica.
- G8: falla «loads the local face reader…» (la misma prueba pasa sola en `m4/camera`; ya era intermitente en ODD-03).
- Navegador: sala real abierta, sin errores de consola; la tecla F llega al servidor («No tenés taser…»);
  HUD del taser y pantalla de desmayo revisados en captura (forzando su visibilidad).
- No verificado a ojo: modelos 3D de huevos, adornos y accesorios, ni la sensación del movimiento
  (el panel del navegador estaba oculto y frena la animación). Cubierto por pruebas de física, no por captura.

## Puesto propio de la ruleta (pedido del usuario tras probar, 2026-12-09)
- Problema: la ruleta era una pizza chica sobre una mesa al fondo del súper (pasillo Dudosos) y no se veía.
- Ahora es un puesto propio afuera, a la derecha del súper y alineado con su frente (`rouletteStand` en
  `content/shop.ts`, x 10,5 / z −1,6 relativo a la pieza del súper): postes, cartel «RULETA DEL BARRIO» a la
  altura del techo, rueda vertical de 0,9 m de radio con una tajada por premio del tamaño de su probabilidad,
  aguja, lamparitas y mostrador con «$5 la tirada · de noche». Sólido propio en `layout.ts` (no se atraviesa).
- La estación `bet-sausage` es `outdoor`: se usa solo desde afuera; las góndolas siguen solo desde adentro.
  Las otras tres timbas cierran el hueco en el pasillo Dudosos.
- `betResult.kind` viaja al cliente y la rueda gira 3,2 s y frena en la tajada del premio (`bet-games.ts`).
- Mostrador a 1,9 m de la rueda: con la cámara de 54° la rueda entera y la aguja entran en pantalla.
- Verificado en el navegador: el puesto se ve desde la entrada sin solaparse con el súper; de noche se tiró
  dos veces (adorno y taser) y la rueda frenó en la tajada del taser. Prueba nueva en `roulette-taser.test.ts`.
- Chequeo: typecheck y lint aprobados; `tests/rules` + G7: 169/169.
- Commit `29722e6` (todo lo anterior, con la ruleta todavía al lado del súper).

## Dos ruletas, una entre cada par de casas (pedido del usuario, 2026-12-09)
- Pedido: «2 ruletas, una en cada esquina entre las 2 casas, para que sea más igualitario». Elegido por el
  usuario: arriba (entre casas 1 y 2) y abajo (entre casas 3 y 4); la del súper se saca.
- `layout.roulettes` (en `layout.ts`) calcula cada puesto en el punto medio de las dos parcelas
  (`ROULETTE_PAIRS` en `content/roulette.ts`), con el frente hacia el súper en cuartos de vuelta. En el mapa
  oficial quedan en (0, −23) y (0, 23), a 4,6 m de los faroles de la calle central.
- Si el punto medio estorba (entrada, lugar del segundo vecino, obra, corralón, otro sólido), el puesto se corre
  por la mediatriz alejándose del súper, de a 1,5 m: sigue a igual distancia de las dos casas. En «pasaje»
  el puesto de abajo tapaba el lugar del segundo vecino (z 13) y quedó en (0, 15).
- La estación de la ruleta ya no está en `stations` (que es solo el súper): `layout.station` devuelve
  `{id:"bet-sausage", stand}` frente al mostrador. `betResult.stand` hace girar solo la rueda donde se jugó.
- Verificado en el navegador: las dos ruedas se ven enteras desde el mostrador; la de abajo giró con un clic
  y pagó $25 (un clic = una tirada); el sólido frena al caminar contra el costado.
- Chequeo: typecheck y lint aprobados; `tests/rules` + G7: 170/170; G9 y G11 (editor y mapas) pasan.

## Pendiente
- Prueba manual del usuario: sensación del movimiento, ubicación de los huevos de pascua,
  ruletas de noche y taser con dos jugadores.
- PR.
