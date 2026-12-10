# Maquetas ODD-06 · Guardarropa, logros, fichas y emotes

Design system revision: 1
Decision: yes (2026-12-09)
Approval: approved (2026-12-09, by user)
Preview: rendered (2026-12-09, `previews/`, 390×844 y 1440×900)

## Pantallas (`guardarropa.html`, barra de estados arriba)

| Estado | Qué muestra |
|---|---|
| `#inicio` | Menú de inicio: miniatura del vecino vestido, botones Guardarropa (con fichas) y Logros. Reemplaza el desplegable «Ropa del barrio». |
| `#guardarropa` | Vista previa del vecino, solapas por lugar del cuerpo y tarjetas con estado: puesto, tuyo, a la venta (fichas), por logro (con progreso) o de la Ruleta. Se puede probar: ponerse, sacarse, comprar. |
| `#emotes-elegir` | Solapa Emotes: elegir los 8 que van en la rueda. |
| `#logros` | 27 logros en 6 grupos, con progreso, fichas y lo que desbloquea cada uno. |
| `#rueda` | En la partida: rueda de 8 emotes con la tecla **B** (mantener, apuntar, soltar). |
| `#emote` | Un vecino haciendo un emote, con el aviso de que moverse lo corta. |
| `#logro` | Aviso de logro desbloqueado y resumen de fichas al terminar la partida. |

El catálogo está en `catalogo.js` (48 prendas en 6 lugares, 10 emotes, 27 logros y fichas por partida) y pasaría tal cual a `packages/shared/src/content/wardrobe.ts`. Los íconos son emoji provisorios: en el juego cada prenda es una pieza del muñeco 3D. La vista previa es un esquema del muñeco.

## Reglas propuestas

- Cada vecino conserva su ropa de base; las prendas se suman encima, una por lugar: cabeza, cara, cuello y pecho, espalda, mano y calzado. La remera sigue con el color del equipo.
- Las prendas se consiguen de tres formas: por logro, comprándolas con fichas o ganándolas en la Ruleta del barrio. Lo que sale en la ruleta queda tuyo para siempre, además de usarse en esa partida.
- Fichas por partida: 10 por jugar, más 25/15/10/5 según el puesto en la tasación, más las fichas de cada logro.
- Los logros los detecta el servidor con lo que ya registra: entregas, sabotajes, arreglos, taser, secretos, ruleta, tasación y eventos del barrio. Las fichas y lo desbloqueado se guardan en el navegador, porque el juego no tiene cuentas.
- Emotes: tecla **B** (se puede cambiar), con una rueda de 8 elegidos en el guardarropa. Todos los ven. Moverse, agarrar algo o quedar inconsciente corta el emote. **Q** sigue siendo caras y avisos.

## Verificación visual (2026-12-09)

Visual verify: passed (2026-12-09, `verify/`, 1440×900 y 390×844)

Son capturas del juego real, tomadas con Chromium sin ventana sobre la GPU, con un perfil de ejemplo (85 fichas y 5 logros).
Muestran el menú de inicio, el guardarropa, la solapa de emotes, un emote de muestra en el vecino del menú, los logros,
la rueda B en la partida, un emote en la partida y un logro real («Explorador», al encontrar la moneda) con su aviso.

- Coinciden con la maqueta: botones del menú con fichas y conteo de logros, solapas con conteo, tarjetas con
  estado (tuyo, puesto, a la venta, por logro con progreso, de la Ruleta), 27 logros en 6 grupos, rueda de 8
  y aviso de logro con fichas y prenda nueva.
- Diferencia buscada: la vista previa no es un dibujo sino el vecino 3D real, que se acomoda al marco, en
  escritorio y en celular.
- Corregido al verificar:
  - El aviso de logro vacío se veía arriba, porque su estilo pisaba `hidden`.
  - Los anteojos y el parche estaban detrás de los ojos; pasaba también con los lentes de la ruleta de ODD-04.
  - La vista previa del guardarropa mostraba solo la cara.
  - Con un emote, la cámara estaba muy cerca: ahora se aleja a 4,4 m y se ve el cuerpo entero.
- No se capturó el resumen de fichas al final de la partida: requiere jugar una ronda entera. La suma la
  cubren las pruebas del perfil.

## Revisión: súper más grande (`tienda-grande.html`)

Pedido del usuario, después de probar: «la tienda es muy chica, adentro están muy pegados los objetos».
Es una revisión de la maqueta aprobada en ODD-05.

Decision: yes (2026-12-09)
Approval: approved (2026-12-09, by user: «la caja ponela en el centro, todo lo demás está bien en la maqueta»)
Preview: rendered (2026-12-09, `previews/tienda-grande-*`, 390×844 y 1440×900)

- La caja pasa al centro, entre la puerta y la isla, en (0; −0,2) relativo al súper (cambio pedido al aprobar).
- El local pasa de 11 × 7,5 a 11 × 10,5 m y crece hacia el fondo. Más ancho no se puede por las calles laterales (x = ±7).
- Se mantienen las mismas secciones, colores, carteles, caja y entrada.
- Los productos quedan a 1,1–1,4 m entre sí, con carteles de precio de 0,82 m. El pasillo del fondo pasa de 1,9 a 3,4 m.

Visual verify (súper más grande): passed (2026-12-09, `verify/tienda-grande-*.png`, 1440×900)

- Se capturó en el juego: entrada, pared izquierda, fondo y la vista hacia la caja desde el fondo. Coincide con la maqueta revisada: 11 × 10,5 m, caja al centro con Don Tito mirando a la puerta, productos separados y carteles que no se tocan.
- Corregido al verificar:
  - El cartel flotante «Caja de Tito» tapaba «Bromas pesadas» visto desde la puerta: pasó al frente del mostrador.
  - Los carteles colgados se leían espejados desde atrás: ahora tienen dos caras, cada una derecha.
