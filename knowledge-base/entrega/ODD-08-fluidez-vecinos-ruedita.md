# ODD-08 · Fluidez, vecinos con más detalle, bots más inteligentes y ruedita para colocar

- Modo: ODD, confirmado por el usuario el 2026-12-10.
- Rama: `odd-08-fluidez`, sobre `odd-07-rendimiento` (`c686896`).
- Pedido: «mejorá la IA de los NPC, la movilidad para que sea más fluida, la del personaje y el salto; que la skin tenga mayor detalle así las reacciones y emotes se ven mejor; que poner el material tenga una ruedita: 3 segundos y, mientras más avanza la casa, 5».
- Decisiones del usuario: colocar es **apretar E una vez y quedarse** (se corta si te alejás, te pegan o soltás el material); mejorar **bots de los equipos y personajes del barrio**; maqueta primero.
- Maqueta aprobada el 2026-12-10: [`ODD-08-mockups/`](ODD-08-mockups/README.md).

## Cambios
- **Ruedita para colocar** (protocolo 4):
  - Servidor (`apps/server/src/construction.ts`): `applyAction` arranca `actor.placing = {at, ticks}` y `stepPlacements` la termina o la corta en cada tic.
  - Se corta si salís de la zona, quedás inconsciente, soltás el material o ya hace falta otro. El material no se pierde.
  - Tarda `placeSeconds(built)`: 3 s con la base en 0 %, parejo hasta 5 s con la base completa y las mejoras (`packages/shared/src/content/delivery.ts`).
  - El aviso de avance y los logros de entrega salen al terminar (`room.ts`, `placements`).
  - Cliente (`apps/client/src/placing.ts`, `ui.css`): ruedita grande en el centro con segundos que bajan, verde al terminar y roja con el motivo si se corta. Ruedita chica con el nombre arriba de los demás que están colocando.
- **Vecino con más detalle** (`avatar.ts`):
  - Cuello, torso que gira aparte de la cadera, codos, muñecas, dedos y pulgar, rodillas, tobillos y botines con suela.
  - Rodilleras, bolsillo con lápiz y manga arremangada.
  - Sigue siendo un solo dibujo por vecino. Las prendas de mano y calzado usan anclas en la muñeca y el tobillo (`grip`, `foot`), así `wardrobe-parts.ts` no cambia.
- **Animación**:
  - El paso avanza con la distancia (no patina) y el cuerpo se inclina al correr.
  - Salto con pose: rodillas y brazos arriba al subir, brazos abiertos al caer y amortiguación al aterrizar.
  - Quieto respira.
  - Los 10 emotes usan codos, rodillas y dedos.
- **Movimiento propio sin tirones** (`main.ts`, `prediction.ts`):
  - El vecino se dibuja entre el paso anterior y el último de la simulación, en vez de suavizar hacia el último con retraso.
  - Las correcciones del servidor se absorben en ~0,1 s; si son de más de 2 m (reaparecer), se ven directo.
  - La pose del salto usa la velocidad predicha, sin esperar al servidor.
- **Los demás, por tic** (`snapshots.ts`): cada foto se ubica por el tic del servidor con un reloj que baja enseguida y sube despacio. La red despareja ya no hace temblar a los demás.
- **Bots** (`construction.ts`):
  - Doblan de a poco (1 rad cada 0,1 s, de una al pie del punto) y aflojan en las curvas y al llegar.
  - Esquivan hacia el lado libre.
  - Si se traban, primero saltan y después se corren y rearman el camino.
  - Vuelven a calcular el camino al despertar.
  - Siguen con el paquete elegido.
  - Esperan la ruedita mirando la obra.
  - Siguen caminando, no corren: los humanos tampoco pueden correr.
- **Personajes del barrio**:
  - Servidor (`district-residents.ts`): aceleran y frenan de a poco, doblan a 4,5 rad/s y toman las esquinas antes de llegar. Se frenan 1,6 s a mirar a un jugador que pasa a menos de 3,2 m (una vez cada 25 s).
  - Cliente (`district/scene.ts`): giro suave, paso según la velocidad real y mirada al jugador cercano.

## Medición
- Bots, 3 partidas cortas simuladas con la ruedita: la IA vieja colocó 251 materiales y la nueva **255**, más parejo entre equipos.

## Verificación
- typecheck, lint y build: aprobados.
- `tests/rules`: aprobados, con pruebas nuevas:
  - `delivery.test.ts`: 3/4/5 s, coloca al llenarse la ruedita y se corta al alejarse.
  - `interpolation.test.ts`: red despareja; falla con el buffer viejo.
  - `fluid-movement.test.ts`: residentes que aceleran y giran de a poco, y un bot que nunca queda quieto más de 4 s.
- G-gates y suites de navegador, corridas de a una con Edge:
  - Aprobadas: `m1/avatar`, G5, G11, `m5/district-ui`, `m5/roof-browser`, `m7/highlights` y `m7/menu`.
  - G10 superó los 300 s de espera: los bots tardan más en completar las 4 casas por la ruedita. Se amplió la espera a 480 s, pero el usuario cortó la nueva corrida antes de terminar, así que no está verificado.
  - `m4/camera` no llega a cargar el lector de caras en 60 s. Esta entrega no toca ese código y no se comprobó si ya fallaba antes.
  - Corridas todas juntas, varias fallaron por tiempo agotado: la máquina estaba saturada.
- Visual, con el módulo real del cliente (`ODD-08-mockups/verify/`):
  - la ruedita corriendo, terminada y cortada, en 1440 × 900 y 390 × 844;
  - el vecino en ocho poses;
  - en el navegador: el menú con los personajes y la repetición de bots caminando con las rodillas dobladas.

## Pendiente
- Prueba manual del usuario: sentir el movimiento y el salto, colocar con la ruedita y ver a otro jugador colocando.
- El protocolo pasó a 4: hay que recargar la página después de desplegar.
- PR.
