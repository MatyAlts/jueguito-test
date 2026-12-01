# ODD-01 · Menú, inventario, carteles, materiales, movimiento y configuración

- ID local: `ODD-01-hud-y-controles` (el proyecto no tiene roadmap).
- Modo: ODD, confirmado por el usuario el 2026-11-30.
- Estado: implementado y verificado localmente (2026-11-30); correcciones del
  2026-12-01. Subido en la rama `odd-01-hud-y-controles`, sin PR ni merge.

## UI Mockups

- Design system revision: 1
- Decision: yes (2026-11-30)
- Mockups: `knowledge-base/entrega/ODD-01-mockups/`
- Approval: approved (2026-11-30, by user)
- Preview: rendered (2026-11-30, `ODD-01-mockups/previews/`)
- Visual verify: differences (2026-11-30, `ODD-01-mockups/verify/`)

## Alcance y aceptación

Pedido del usuario:

1. Menú de Esc prolijo e intuitivo, con opción de salir.
2. Recuadro inferior de mano/inventario: objeto seleccionado o «nada».
3. Animaciones de objetos pulidas.
4. Precio y descripción de uso en el cartel de cada objeto de la tienda.
5. Materiales de construcción señalizados.
6. Más movilidad y salto.
7. Apartado de configuración de sensibilidad y sonido en el menú.

Los criterios de aceptación detallados son las maquetas.

## Decisiones

- Diseño visual: `system-and-mockups` (usuario, 2026-11-30). Sistema revisión 1
  aprobado. Ver `design-system/README.md`.
- Observado antes de empezar: ya se podía saltar (≈ 0,95 m) y ya existían
  sensibilidad y volúmenes de música, efectos y voces.
- Movimiento (usuario, 2026-11-30): salto ≈ 1,4 m, margen al salir de un borde,
  sin doble salto, «que no se pueda correr», velocidad de caminar igual. Se
  aplicó quitando Shift para los jugadores; el usuario aprobó las maquetas sin
  objetar esa interpretación. Los vecinos del barrio (NPC) conservan `sprint`.
- `cart` (Carretilla) y `sneakers` (Zapatillas) no tenían efecto en el código.
  Se quitaron de la tienda según la recomendación informada al usuario, que
  respondió «si». La maqueta `tienda.html` todavía los listaba con un aviso.
- Nuevo ajuste «Volumen general», que multiplica música, efectos y voces.

## Cambios

- Compartido: `content/movement.ts`, `content/shop.ts`, `content/item-info.ts`
  (nuevo), `physics.ts`. Servidor: `room.ts` ignora `sprint` de jugadores.
- Cliente, nuevos: `ui.css`, `hand.ts`, `item-card.ts`, `price-sign.ts`,
  `material-markers.ts`, `prop-motion.ts`.
- Cliente, modificados: `index.html`, `main.ts`, `store.ts`, `population.ts`,
  `plots.ts`, `controls.ts`, `products.ts`, `face-camera.ts`, `room-panel.ts`,
  `feel/{settings,soundscape}.ts`, `feel/style.css`, `style.css`,
  `highlights/{index.ts,style.css}`, `voice/panel.ts`.
- Pruebas: `tests/m7/experience.test.ts` (pestañas), nuevas
  `tests/m7/pause-menu.test.ts`, `tests/rules/movement-and-hud.test.ts`,
  `tests/rules/hand-and-markers.test.ts`.
- Base Git: rama `main`, HEAD `4558dad`, árbol limpio antes de empezar.

## Verificación

- `npm run typecheck`, `npm run lint`: aprobados.
- `npm run build`: aprobado.
- Suite completa, un archivo por vez (antes de corregir `experience.test.ts`):
  174 de 180. Fallas: G4 y `m7/experience` (la prueba no abría la pestaña
  Sonido; corregida), `m7/menu` (sin build; aprobó tras `npm run build`),
  `m4/camera` y G8, `m1/avatar`.
- `npm run verify`: aprobadas G1–G7, G9 y G11; fallaron G8 y G10.
  - G8: la prueba de cámara también falla en una copia limpia de `4558dad`.
  - G10: ver el apartado siguiente.
- `m1/avatar`: falta el navegador de Playwright y un servidor aparte; no
  ejecutada.
- G10 (vistas exigentes): en `verify` venció la espera de 300 s a que los
  vecinos terminen las cuatro casas. Repetida sola, aprobó (157 s, 228 llamadas
  de dibujo; límite 300). La copia limpia dio 202 llamadas. En la suite completa
  también había aprobado. Se considera intermitente. Memoria y recursos tras
  diez revanchas: aprobado.

## Verificación visual

Revisado en Chromium a 1440×900, con capturas extra a 1366×700 y 1024×640, sin
errores de consola ni pedidos fallidos en las corridas que los registraron:
pausa, confirmar salida, Sonido, Mouse, Pantalla, Teclas, mano vacía, material,
revoleo, sin pagar, ficha de defensa y de apuesta, carteles de góndola, señales
de material (necesario, en el borde, entrega) y salto (pico medido 1,34 m).

Diferencias (ninguna bloqueante ni mayor):

- Menor: la ficha de producto va más arriba que en la maqueta.
- Menor: de cerca, el cartel de apuesta ocupa buena parte de la pantalla y tapa
  el objeto de la mesa.
- Menor: no hay rótulo «Tu corralón · pareja» bajo las pilas; el dato va en la
  señal.
- Menor: la mano vacía siempre dice «No tenés ningún objeto seleccionado»
  (la maqueta de materiales mostraba otro texto).
- Menor: los avisos sobre la mano usan los textos que ya tenía el juego.
- Menor: al revolear dice «Clic der. soltar y lanzar».

No comprobado a la vista: paquete pago, carga pesada, fichas de sabotaje con
descuento y de herramienta, y el movimiento de las animaciones (agarrar, llevar,
caer, colocar en la obra). Las capturas de la mano son anteriores al último
ajuste de textos, cubierto por `hand-and-markers.test.ts`. El juego es solo para
computadora: a 390 px de ancho con puntero de mouse el HUD se superpone.

## Pendiente

- Prueba manual del usuario (animaciones y sensación del salto).
- PR y merge.

## Correcciones tras la primera prueba del usuario (2026-12-01)

Devolución: «no estan los materiales, no esta claro donde estan los materiales,
ni el deposito y tampoco esta la ruleta».

Causas: cada pareja tiene dos paquetes, los vecinos se los llevan y algunos
quedaban tirados para siempre (observado a 34 m); la señal propia desaparecía
con el corralón vacío y en la sala previa; el aviso mandaba a «la rotonda»; el
cartel de apuesta agregado en esta entrega tapaba la ruleta.

- Regla nueva de juego (sin aprobar por el usuario): un paquete a más de 3,5 m
  de todo corralón y sin dueño vuelve al suyo a los 20 s (`strandedSeconds`).
  El robado a otro corralón se queda donde está.
- Corralón propio siempre señalizado, con rótulo «Tu corralón · pareja» y
  rótulos rivales cercanos, como en `materiales.html`.
- Textos fuera de la maqueta: «Los materiales llegan al empezar» y «Vacío: tus
  paquetes están afuera». El aviso nombra el material y la distancia.
- Cartel de apuesta en el frente de la mesa. Reemplaza las diferencias visuales
  «cartel de apuesta» y «sin rótulo Tu corralón» anotadas arriba.

Verificación: typecheck, lint y build aprobados. Suite completa 178 de 181
(fallan `m4/camera` y G8, que ya fallaban en la copia limpia, y G4: entraron 7
de 8 jugadores antes del límite). `verify`: G1–G3 y G5–G7 aprobadas, G4 falló;
**interrumpida en G8 a pedido del usuario**, sin correr G9–G11. G4 queda sin
diagnosticar. Visual: corralón y ruleta vistos en captura antes del último
ajuste de texto y margen de las señales.

## Tiempo y consumo

- Inicio del primer bloque registrado: 2026-12-01T01:43:10Z (la exploración
  previa no quedó cronometrada). Último registro: 2026-12-01T02:51:08Z; no se
  descontaron pausas.
- Tokens: la sesión no tiene telemetría habilitada; falta recuperar la evidencia
  antes de cerrar la entrega.
