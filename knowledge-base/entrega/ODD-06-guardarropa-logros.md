# ODD-06 · Guardarropa con desbloqueos, logros, fichas y emotes

- Modo: ODD, confirmado por el usuario el 2026-12-09.
- Rama: `odd-06-guardarropa-logros`, sobre `odd-05-rendimiento-tienda` (`1c50621`).
- Maqueta: `Decision: yes`, aprobada por el usuario el 2026-12-09 (`ODD-06-mockups/`).

## Pedido
«En la página de inicio, todo un sistema de personalización de skin: cada personaje ya viene con la suya, pero que se pueda personalizar con prendas y objetos que se vayan desbloqueando. Y dentro del juego, un menú de reacciones para que el personaje haga un baile o emote.»

Respuestas del usuario:
- Desbloqueo: por logros («hay que desarrollar todo el sistema de logros, por ejemplo ganar una partida, dejar inconsciente a otro jugador»; un catálogo amplio de accesorios y de logros), por fichas para comprar, y los premios de la ruleta quedan.
- Emotes: con una tecla nueva y su propia rueda.

## Punto de partida
- El menú de inicio tiene la elección de vecino y «Ropa del barrio»: 4 conjuntos que se desbloquean por partidas jugadas, guardadas en `localStorage` con la clave `vecinos-partidas` (`casting.ts`).
- La ruleta de ODD-04 da 5 accesorios de cabeza (`ActorState.cosmetic`) que solo duran esa partida.
- **Q** abre una rueda con 6 caras y 6 avisos; no hay emotes de cuerpo.
- El muñeco (`avatar.ts`) se arma con elipsoides sobre articulaciones (cabeza, cadera, brazos y piernas), dibujados en un solo InstancedMesh, así que cada prenda son una o más piezas nuevas.

## Propuesta (maqueta)
Ver `ODD-06-mockups/README.md`: 48 prendas, 10 emotes, 27 logros en 6 grupos, fichas por partida, guardarropa y logros en el menú de inicio, y rueda de emotes con B.

## Implementado (2026-12-09)
- `packages/shared/src/content/wardrobe.ts`: catálogo generado desde `catalogo.js` (48 prendas, 10 emotes, 27 logros), con estadística por logro, `Feat` y `cleanEquipment`. «Fiaca» cuenta cualquier caída (taser, cáscara, cemento, gansos, carta), no solo el taser.
- `packages/shared/src/profile.ts`: perfil en `localStorage` (`vecinos-perfil`): fichas, compras, equipo, rueda y logros. Las partidas de `vecinos-partidas` se migran.
- Protocolo v2: `ActorState.equipment` y `emote`, la opción `equipment` al entrar, el mensaje `emote` (cliente) y el mensaje `feat` (servidor).
- Servidor: la tienda avisa caídas, taser (y dos aciertos), secretos, tiradas, taser ganado, accesorios, sabotajes, pizzas, robos, tres defensas y arreglos; para los arreglos se agregó el hook `repaired` en `sabotage.ts`. La sala avisa entregas (con lluvia), obras terminadas y la primera, y el puesto en la tasación. Moverse corta el emote, y el emote vence por tiempo.
- Cliente: `wardrobe-parts.ts` (piezas de las 48 prendas), `avatar.ts` (viste y anima los 10 emotes), `controls.ts` + `emote-wheel.ts` (tecla B), `casting.ts` (vecino del menú vestido; se corre a la izquierda con el guardarropa abierto), `wardrobe-ui.ts` + `wardrobe.css` (guardarropa, logros, avisos de logro y resumen de fichas) y el cableado en `main.ts`.
- Pruebas: `tests/rules/wardrobe.test.ts` (7, aprobadas). typecheck y lint aprobados.

## Verificación (2026-12-09)
- typecheck, lint y build: aprobados.
- `tests/rules` + G7: 185 de 185. Las pruebas nuevas cubren:
  - el catálogo;
  - que cada prenda tenga piezas en el muñeco;
  - el perfil: migración, fichas por puesto, colecciones, ruleta, compras y almacenamiento roto o adulterado;
  - los avisos del servidor: taser y doble, secretos, tiradas con accesorio y arreglos.
- G10: aprobado, con 280 llamadas de dibujo y la memoria estable en diez revanchas.
- `m7/pause-menu`: aprobado.
- `m7/menu`: aprobado después de rehacer el build. Con un build viejo falla, porque el cliente de producción tenía el protocolo 1 y el servidor ahora tiene el 2.
- Verificación visual contra la maqueta: aprobada (`ODD-06-mockups/verify/` y su README).

## Después de la prueba del usuario (2026-12-09)
- «Las reacciones con la B se hacen como a la espalda»: el vecino mira hacia −z, y girar el brazo en x con ángulo negativo lo llevaba atrás. Se invirtió el signo en los 10 emotes y en los gestos de la rueda Q («Señalar» apuntaba hacia atrás). Verificado de frente: «Saludar» y «Aplaudir».
- «La tienda es muy chica, están muy pegados los objetos»: el súper pasó de 11 × 7,5 a 11 × 10,5 m hacia el fondo (maqueta `tienda-grande.html`, aprobada con la caja al centro).
  - Cambiaron paredes, piso, techo, colisiones (`movement.ts`; `layout.ts` mueve las paredes con la pieza hasta z = −9) y los adornos del fondo (`district/scenery.ts`).
  - También las góndolas (1,1–1,4 m entre productos), los carteles (0,82 m), la caja en (0; −0,2) y `map-validation.ts` (alcance 8,5 m y radio 5,5 m del súper).
  - Pruebas actualizadas: `physics.test.ts` (pared del fondo en −8) y `shop-layout.test.ts` (caja al centro y productos a 1,1 m o más).
- Verificación: 185/185 en `tests/rules` + G7; G9, G10 (281 llamadas de dibujo) y `m7/menu` aprobados; visual del súper aprobada.

## Pendiente
- Prueba manual del usuario: vestir al vecino, jugar una partida entera y ver el resumen de fichas; probar los emotes con otro jugador.
- PR.
