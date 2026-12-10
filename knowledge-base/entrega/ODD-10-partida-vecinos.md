# ODD-10 · Armar la partida y vecinos más humanos

- Modo: ODD, confirmado por el usuario el 2026-12-10.
- Rama: `odd-10-partida-vecinos`, sobre `odd-09-fisicas` (`594a546`).
- Pedido:
  - Personalizar más la partida: cuántos NPC, si es de día o de noche, transición más rápida.
  - Pulir los personajes para que sean menos geométricos y más humanos, sin perder la esencia.
- Decisiones del usuario:
  - Duración de 7, 10 o 15 min.
  - Bots por pareja y cómo juegan.
  - Cielo y anochecer.
  - Sabotajes y eventos siguen en todas las partidas.
  - Vecinos en la versión «suave».
- Maquetas aprobadas el 2026-12-10: [`ODD-10-mockups/`](ODD-10-mockups/README.md).

## Cambios
- **Opciones de partida** (`packages/shared/src/content/match-options.ts`, protocolo 6):
  - `MatchOptions` guarda la duración, los bots por pareja, la dificultad, el cielo y el anochecer.
  - `cleanMatchOptions` valida lo que llega por la red.
  - `matchClock` arma los momentos de la partida. Normal: los de siempre, escalados. Temprano: la tarde al 25 % y la noche al 50 %; la campana y la victoria se corren igual.
- **Reglas de la partida** (`match.ts`):
  - `MatchEngine` acepta las opciones; sigue aceptando el booleano de antes, para las pruebas.
  - Las fases, la campana y la victoria usan el reloj nuevo.
  - El estado lleva `options` y `clock`.
- **Sala** (`room.ts`):
  - El anfitrión manda `options` mientras elige; la foto de la sala previa lleva `lobby` para que todos lo vean.
  - `start` acepta `{options}`, y también `{short}` de antes.
  - `fillBots` completa cada pareja hasta los bots elegidos. Si no hay bot para reemplazar, quien entra en plena partida va a la pareja con menos vecinos.
- **Dificultad de los bots** (`construction.ts`, `bot-errands.ts`):
  - Tranquilos: más lentos, no corren, se distraen más, van menos al súper y se defienden más.
  - Picantes: corren desde 7 m, casi no se distraen, van más seguido y le sabotean al que va primero.
  - Tocan la campana según la noche del reloj nuevo.
- **Cielo** (`lighting.ts`): «siempre de día» o «siempre de noche» fija la luz, las lamparitas y la linterna; el reloj sigue igual.
- **Interfaz** (`index.html`, `style.css`, `match-view.ts`):
  - El cartel «Armá la partida» con las opciones, como en la maqueta.
  - Los invitados ven el resumen.
  - La campana muestra cuándo abre según el reloj nuevo.
- **Vecinos suaves** (`avatar.ts`):
  - Cabeza: cráneo, mandíbula, mentón y mejillas; nariz con puente; labios; orejas con hueco.
  - Ojos con iris de color por personaje y párpado; el iris se mueve con la mirada.
  - Cuerpo: torso con cintura, hombros, brazos afinados con codo y muñeca, mano con cuatro dedos y pulgar, y zapatillas redondeadas.
  - Se achicaron el delantal de La Tota y la riñonera violeta para el torso nuevo.
  - Piezas lisas de cerca (menos de 16 m) y simples de lejos, compartidas entre todos los vecinos (`detail` en `population.ts`).
- Pruebas que arrancaban con `#short` ahora usan `#start` (10 min por defecto).

## Verificación
- typecheck, lint y build: aprobados.
- `tests/rules`: aprobados, con `match-options.test.ts` nuevo: validación, relojes de 7, 10 y 15 min normal y temprano, noche a la mitad y resumen para invitados.
- En el navegador (Edge, partida real; capturas en `ODD-10-mockups/verify/`):
  - Una anfitriona eligió 7 min, sin bots y siempre de noche, y un invitado a 390 px vio el resumen.
  - La partida arrancó con 2 jugadores y sin bots, con el barrio de noche a la mañana. Sin errores en consola.
  - El vecino suave se vio en 8 poses.
- Suites del navegador, de a una con Edge, después del push:
  - Aprobadas: G3 (4), G4 (7), G5, G9 (2), G11 (3), `m7` (8) y `m1`.
  - G10 (2): la escena más cargada a 1080p dio 290 llamadas de dibujo (límite 300) y 457 296 triángulos (límite 500 000). Pasa, pero con poco margen.
  - G8 y `m5/roof-browser` fallaron una vez en la corrida larga. Solas, `m5/roof-browser` y la prueba de voz de G8 pasaron. La prueba del lector de caras de G8 no carga el modelo en 60 s; es el mismo problema de `m4/camera` desde ODD-08 y no depende de esta entrega.
- Corregido durante la verificación: el cartel de la sala se veía aun oculto (tapaba «Entrá al barrio» en pantallas angostas), el anfitrión veía el resumen del invitado y el cartel quedaba debajo de los botones de voz en pantallas angostas.

## Pendiente
- Prueba manual: los bots tranquilos y picantes, el anochecer temprano y los vecinos de cerca.
- El protocolo pasó a 6: hay que recargar después de desplegar.
- PR.
