# ODD-07 · Que el juego sea menos demandante

- Modo: ODD, confirmado por el usuario el 2026-12-10.
- Rama: `odd-07-rendimiento`, sobre `odd-06-guardarropa-logros` (`467520e`).
- Pedido: «optimizalo, hacelo que no sea tan demandante». Síntomas según el usuario: la PC calienta o hace ruido, FPS bajos, máquinas modestas y el servidor. Se acordó calidad automática: el juego baja el detalle solo si la PC no llega.
- No hay cambios visuales en PCs que llegan; por eso no hay maqueta.

## Medición antes (2026-12-10)
Chromium sin ventana sobre la GPU real (Intel Iris Xe), 1440 × 900, partida con 8 vecinos, perfilador de CPU de Chrome:
- Hilo principal ocupado: **27 % en el menú** (redibujaba el barrio entero detrás de una pantalla quieta, a 60 cuadros) y **43 % en la partida**. Casi todo era three.js preparando cada objeto (`setProgram`, `renderBufferDirect`, `uniformMatrix4fv`).
- GPU: 2–7 ms por cuadro, con margen.
- Llamadas de dibujo: hasta 230. Entre ellas, 68 carteles con textura (precios, secciones, afiches) y los 28 productos del súper, que se dibujaban aunque no se vieran.
- Servidor: tic de 0,15 ms (0,5 % de un núcleo), así que no es el problema. Las fotos de la sala pesaban **13 KB × 20 por segundo ≈ 258 KB/s por jugador**; los objetos del mapa (6 KB) y el estado del barrio (3,7 KB) iban completos en cada foto.

## Cambios
- **Tope de cuadros** (`main.ts`): 60 en la partida y 30 en el menú. Lo que sobra pasa al cuadro siguiente, así una pantalla de 144 Hz promedia 60 en vez de dibujar 144.
- **Calidad «Automática»**, nueva y por defecto (`feel/auto-quality.ts`): si el promedio de los cuadros pasa el 120 % del objetivo, baja la resolución un 15 % por vez (mínimo 0,6). Con margen por un rato, la sube de a 0,1 hasta la de Media.
- **Calidad «Baja» de verdad**: sin suavizado de bordes (se elige al crear el renderizador, o sea al recargar) y sin linterna ni lamparitas de noche (`lighting.ts`, parámetro `lite`). Antes solo bajaba la resolución.
- **Interior del súper solo de cerca** (`store.ts`): a más de 16 m de la puerta y afuera, no se dibujan productos, carteles ni muebles. El techo queda.
- **Fotos de la sala más livianas** (`packages/shared/src/snapshot-delta.ts`, protocolo 3): una completa por segundo y, entre medio, solo los objetos que cambiaron, los que desaparecieron, y el estado del barrio solo si cambió. El cliente las completa al llegar (`SnapshotAssembler`); quien entra tarde espera la próxima completa (a lo sumo 1 s).
- Sonda `?debug=render` (`performance.ts`): `bench(frames, ratio)` mide el costo de dibujar (CPU + GPU) y `census()` cuenta qué se dibuja.
- Pruebas: `snapshot-delta.test.ts` (40 s de partida real: cada foto reconstruida es idéntica a la completa, entrar tarde funciona y se manda < 60 %) y `auto-quality.test.ts`.
- **Arreglo de ODD-06**: G3, G5, G8 y `m7/moderation` entraban con `protocol:1` escrito a mano y fallaban desde que el protocolo pasó a 2 (ODD-06 no los había corrido). Ahora usan `PROTOCOL_VERSION`.

## Medición después
- Hilo principal en el menú: 27,1 % → **6,1 %**.
- Partida lejos del súper (casi toda la partida): 42,6 % → **25,8 %**. Cerca del súper: 42,6 % → 40,3 %, porque ahí se ve el interior.
- Llamadas de dibujo en la vista más cargada (lejos del súper): 230 → **149**.
- Red: **47 %** de lo que se mandaba (≈ 120 KB/s por jugador en vez de 258).
- GPU: sin cambios (~2 ms por cuadro).

## Verificación
- typecheck, lint y build: aprobados.
- `tests/rules` + G7: 186 de 186, más `auto-quality` (2).
- G3, G5 (red con latencia y corte TCP), G8 (cámara y voz), G10 (281 llamadas, memoria estable), G11 (15 eventos del barrio), `m7/moderation`, `m7/menu` y `m7/highlights`: aprobados.

## Pendiente
- Prueba manual del usuario en su PC y en una notebook: calor, fluidez y la calidad «Automática».
- El protocolo pasó a 3: hay que recargar la página después de desplegar.
- PR.
