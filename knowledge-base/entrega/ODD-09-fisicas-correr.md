# ODD-09 · Colisiones que no se atraviesan y correr con aguante

- Modo: ODD, como las entregas anteriores; alcance acordado con el usuario el 2026-12-10.
- Rama: `odd-09-fisicas`, sobre `odd-08-fluidez` (`0c372b3`).
- Pedido: «mejorá las físicas y colisiones; que con Ctrl el personaje corra, un poco más rápido o el doble».
- Decisiones del usuario:
  - Shift corre siempre, y Ctrl solo en pantalla completa (fuera de ahí Ctrl+W cierra la pestaña de Chrome).
  - Correr es 1,6× (10 m/s), con aguante.
  - Los bots corren y con material en la mano se camina.
  - El problema de colisiones es «atraviesa o se mete en cosas».
- Maqueta aprobada el 2026-12-10: [`ODD-09-mockups/`](ODD-09-mockups/README.md).

## Cómo se buscó qué se atravesaba
Planta a la altura del cuerpo (`?debug=render`, `vecinosRender.slice(solids)` en `performance.ts`):
- Dibuja desde arriba todo lo que hay entre 0,3 y 1,5 m y tapa en negro las cajas de choque.
- Lo que queda blanco se puede atravesar. Cada mancha sale con su posición y el objeto que la dibuja.

Lo que apareció:
- El interior del súper entero: isla, mesas de productos, caja, mesas de timba y respaldos.
- El pizarrón de la vereda y Don Tito.
- En las casas, los ambientes y muebles comprados.
- Quedan sin colisión a propósito: las sorpresas para agarrar (plato volador, fantasma, gato) y los banderines.

## Cambios
- **Muebles del súper** (`packages/shared/src/content/shop.ts`, `shopFixtureSolids`):
  - Cajas de choque armadas con las mismas posiciones que dibuja `store.ts`; `layout.ts` las suma rotadas con el súper.
  - `stationFront` da dónde pararse frente a cada góndola.
  - La validación de mapas (`map-validation.ts`) pide llegar al frente de la caja y no al centro del súper, que ahora es mueble.
- **Ambientes y muebles de las casas** (`content/house-extras.ts`):
  - Posiciones compartidas entre el dibujo (`site-choices.ts`) y la física.
  - `syncConstruction` crea y rehace sus colisiones cuando cambian.
- **Bots en el súper** (`bot-errands.ts`):
  - Rodean la caja por un costado.
  - Para la isla de atrás y el fondo, bajan por el pasillo lateral (x = ±3,9).
  - Se paran en el frente de la góndola.
- **Correr** (protocolo 5):
  - Física compartida (`physics.ts`, `movement.ts`): 10 m/s hacia adelante, con 5 s de aguante.
  - El aguante se recupera a 0,7 por segundo tras 0,8 s sin correr. Vacío, se vuelve a correr al 30 %.
  - Hacia atrás no se corre. Con cualquier cosa en la mano se camina.
  - El servidor ya no fuerza `sprint:false`.
  - El aguante viaja en la foto (`stamina`, `winded`) y corrige la predicción.
- **Bots**: piden correr en tramos de más de 12 m, derechos y sin material. Los limita el mismo aguante.
- **Controles** (`controls.ts`, `settings.ts`):
  - Tecla «Correr» con Shift, configurable.
  - Ctrl corre solo con la pantalla completa y el teclado tomado (Keyboard Lock).
  - El cliente no pide correr si lleva algo, para no desfasar la predicción.
- **Pantalla completa** (`fullscreen.ts`):
  - Botón en la pausa que entra a pantalla completa, toma el teclado y vuelve al juego.
  - Sin Keyboard Lock (Firefox, Safari), la pantalla completa funciona igual, pero Ctrl no corre.
- **Barrita de aguante** (`index.html`, `ui.css`): arriba de la tarjeta de la mano y solo si no está llena. Roja y con «Sin aire» si se vacía.

## Medición
- Bots en 3 partidas cortas simuladas: 255 materiales colocados antes y **264** con correr y los muebles nuevos.

## Verificación
- typecheck, lint y build: aprobados.
- `tests/rules`: 134 de 134. Hay pruebas nuevas:
  - `sprint-and-solids.test.ts`: 10 m/s y sin aire a los 5 s, recuperación, no corre hacia atrás ni cargando, choca con ambientes y muebles.
  - `physics.test.ts`: frena en la caja y llega por el pasillo hasta las góndolas del fondo.
- En el navegador (Edge, 1440×900 y 900×700, partida real): con Shift+W recorrió 7,5 m en 1,5 s hasta frenar en la caja. La barrita bajó al 70 % y terminó en «Sin aire». La pausa muestra «Pantalla completa». Consola sin errores. Capturas en `ODD-09-mockups/verify/`.
- Suites en el navegador, de a una con Edge: G3 (4), G5 (red con latencia y corte), G8 (3), G11 (3), `m5` (2), `m7` (8) y `m1/avatar`: aprobadas. G10 y `m4/camera` no se corrieron.
- Pantalla completa con teclado tomado: no automatizable (pide un clic real); queda para la prueba manual.

## Pendiente
- Prueba manual: correr con Shift, la pantalla completa con Ctrl, y chocarse con muebles del súper y de las casas.
- El protocolo pasó a 5: hay que recargar después de desplegar.
- PR.
