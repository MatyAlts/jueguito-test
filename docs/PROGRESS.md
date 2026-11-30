# Progreso

## M0 en curso

El repositorio contiene el prototipo original. Todavía no hay mediciones G1–G11. Node y npm no aparecen en PATH.

## Plan de entrega

1. M0. Preservar el prototipo en legacy, preparar workspaces, verificación reproducible y documentación.
2. M1. Probar movimiento, caras e impactos en dos navegadores.
3. M2. Completar una partida con bots y revancha.
4. M3. Verificar sabotajes, reparaciones y distribución de victorias en 200 partidas.
5. M4. Medir audio remoto y sincronización facial.
6. M5. Comprobar acceso al contenido del barrio.
7. M6. Crear, publicar y jugar un barrio desde el editor.
8. M7. Medir render y memoria, verificar accesibilidad, producir el diario y cerrar la auditoría.

Cada hito requiere juego en navegador, capturas revisadas en ambos tamaños, revisión independiente, correcciones y commit. El cierre requiere un clon limpio.

## Próximo paso

Preparar Node y npm locales y verificar versiones antes de instalar dependencias.

## Evidencia M0

En un clon local limpio, npm install agregó 282 paquetes. npm run dev levantó Vite (HTTP 200 en 5174 porque 5173 estaba ocupado) y Colyseus (/health devolvió status ok, protocolo 1). npm run verify ejecutó los once gates. G1 pasó con 22 pruebas y G2 con 136326 bytes gzip. G3–G11 fallaron por suites aún ausentes, código global 1.

Entrada, movimiento y regreso con Esc probados en navegador. Las capturas docs/capturas/M0-1366x768.png y M0-1920x1080.png se abrieron tras corregir el título. La revisión encontró un problema en el arranque de producción y otro en el criterio de capturas. Se agregó el punto de entrada y la comprobación de botón habilitado. Pendiente confirmación independiente de correcciones.

M0 cerrado. Revisión independiente de seguimiento: major y minor cerrados; el entrypoint de producción sirvió el juego y la salud de salas en puertos independientes. La imagen Docker no se ejecutó.

## M1 en curso

Conectar dos clientes, compartir movimiento, cara y objetos con autoridad de sala; medir impactos, recuperación y juego en navegador.

## Prueba integrada M1

Dos navegadores en una sala con un tercer cliente observador. scripts/play-m1.mjs comprobó el agarre y lanzamiento de un objeto, el desplazamiento, el salto y la mirada en snapshots del servidor. Ambas capturas en modo selfie se abrieron y se verificó el cartel de nombre. La suite de avatar en Chrome midió 99,93 % de coincidencia del texto desde ambos lados y un desplazamiento de 51,74 píxeles de pupilas al variar la mirada. El observador no alteró la pose local. Las pruebas de física cubren pared, salto, disputa de agarre e impacto con recuperación. Las dos pruebas de interpolación pasaron.

La revisión independiente encontró un major en la selección de gesto con Q y un minor de descubribilidad de E. Falta volver a probar las correcciones antes de cerrar M1. Para reproducir las pruebas integradas en esta máquina, el npm temporal está en %TEMP%/vecinos-runtime; se probó el cliente en 5175 contra el servidor en 2568 para evitar interferir con el clon M0.

M1 cerrado. Segunda revisión independiente con dos clientes: cero blocker y cero major abiertos. El revisor eligió tres gestos con Q y el mouse, verificó la indicación de E y comprobó cinco pruebas de física, incluido giro y alcance cargado superior a 1,8 veces el tiro corto. Permanecen dos minor: la barra se muestra con manos vacías y un toque que cae entre dos ticks puede tener más alcance que una carga breve. El build pasó. Las 30 pruebas de reglas y de render de avatar pasaron. La diversión durante cinco minutos queda para dos personas.

## M2 en curso

El siguiente criterio es terminar una partida y pedir revancha en la interfaz normal con bots. Primero integrar el modelo de obra, el reloj de fases, la inauguración y la tasación en la sala.

### Evidencia parcial M2

- Motor de obra y tasación: 12 pruebas. Campana a los 540 s y cierre más temprano a los 630 s en estándar. En modo corto la escala es 10/16. Quitar la luz al final cancela el bono.
- G3 pasó con cuatro pruebas que incluyen la lectura de nombres desde lados opuestos, la mirada propia y el rechazo de posiciones enviadas por un cliente SDK.
- G4: ocho ventanas entraron, jugaron, recibieron la misma tasación y pidieron revancha. Se observó la ronda 2 sin errores de consola. Se aisló Vite de los cambios de archivos durante el test.
- Se probaron partidas completas de navegador con siete bots y un reloj acelerado exclusivamente en servidor de test. Capturas de mañana y tasación en docs/capturas/M2-*.
- G5 inicial midió 96786 B/s. Se habilitó compresión negociada de WebSocket. La ampliación de la prueba detectó una ráfaga de entradas acumuladas al reconectar. Falta cerrar la reparación y repetir con el umbral original.
- Revisión M2 en curso. Las observaciones de estilos, ciclo nocturno y comentarios de tasación están en corrección.

#### Correcciones verificadas de M2

G5 volvió a medir tras habilitar compresión y descartar intenciones obsoletas durante desconexión. Observó RTT 162 ms, 8640 B/s, reconexión con token, la misma identidad y error final 0,0032 m. G4 volvió a pasar después de exigir movimiento visible de cada uno de los ocho jugadores. Hubo una tasación común, ocho pedidos y segunda ronda en 47,8 s de prueba.

Se agregó luz nocturna y linterna, inspección casa por casa, comentarios por rubro, estilos estructuralmente diferenciados, marcas físicas de elección de obra, hueco resaltado y visita visible de Doña Porota. Un test comprueba su recorrido, espera ante puerta cerrada y entrada efectiva. Las 48 pruebas de reglas y G3 pasaron juntas. Una simulación estándar con ocho bots y física a 30 Hz terminó con [28,29,28,29] aportes y cuatro casas mínimas completas. Falta confirmación final del revisor de M2.

M2 cerrado. Revisión fresca final en Chrome: cero blocker, major y minor abiertos de los reportados. El revisor observó 78/78/78/65 puntos, desempate, revancha y reinicio a $28 y 0/12. La prueba de huésped y las pruebas de reglas cubren la fiesta. G5 final con ocho actores en movimiento simultáneo registró 9366 B/s, RTT 160 ms, 3,2 mm de error al recuperar la conexión.

## M3 en curso

Integrar sabotajes con aviso y contramedida, compras y timba física en Súper Tito, reglas de inmunidad y balance de 200 partidas.

### Evidencia parcial M3

Súper Tito tiene interior, góndolas, caja, libreta de fiado y cuatro juegos con límite de apuestas. En Chrome se compró una banana con descuento ($8 a $6), se pagó, se instaló en una parcela rival, la víctima recibió el aviso y reparó. La prueba de red verificó cargo, autor, testigo y desaparición del daño. Las capturas M3 en ambas resoluciones se abrieron.

G6 completó las 200 semillas 0 a 199 con ocho bots físicos y 200 casas mínimas o más, victorias [45,54,50,51] en 169,07 s. Se está repitiendo tras unificar la entrada contextual de bots y humanos. G7 pasó 64 pruebas de sabotajes, cooperación, contramedidas e inmunidad. La prueba de carta ahora exige que pasar de largo sea seguro y que abrir el buzón cause impacto y permita reparación.

Se corrigieron robo físico de materiales, persecución del ganso, mezcla mojada, pintura de fachada, visita del inspector, defensas visibles, horario nocturno de Dudosos y distinción entre abrir y trabar el buzón. Revisión M3 aún abierta sobre avisos simultáneos.

M3: segunda medición G6 con el mismo recorrido contextual para bots y humanos. 200/200, victorias 51/52/60/37, exit 0 en 164,06 s. El recorrido cooperativo de viga pasó con transferencia al compañero si se retira el primer portador. Se conservaron las 64 pruebas G7 (incluido el impacto de la carta tras abrirla) y se comprobó que una apuesta de mañana no descuenta monedas. El build, lint y tipos pasaron.

M3 cerrado. En retest independiente con dos incidentes simultáneos, Chrome mostró la mecha destacada y la térmica debajo, ambas dentro del panel a 1366x768. Se verificaron el horario, el buzón y la reparación del ganso. Cero blocker, major o minor abiertos de esa revisión.

## M4 en curso

Voz de proximidad, sincronización de boca, opciones de micrófono, expresiones y cámara opcional local. G8 requiere señal real de audio de prueba entre dos navegadores.

### Evidencia parcial M4

G8 pasó con dos navegadores y pista de audio de prueba transmitida por WebRTC. RMS de salida 0,02643 a 5,05 m, 0,00580 a 14,82 m y 0,00857 con pared a 4,86 m. Boca remota 0,760 al hablar y 0 al silenciar, 486 snapshots cuantizados. Un tercer navegador sin micrófono caminó más de un metro. Pruebas adicionales observaron que V y pulsar para hablar cortan la voz y que las pistas pasan a ended al salir.

Se probó la ruta HTTPS local con certificado temporal, sin instalar una autoridad en el sistema. Edge entró en una sala por wss bajo /salas; secureContext devolvió true. La cámara usa el modelo local oficial de MediaPipe bajo consentimiento. Chromium con cámara falsa descargó los assets únicamente al activarla y liberó la pista al apagar. Se incorporó vista previa en vivo del elenco. Pendiente cierre independiente del hito.

## Corte por límite de iteraciones

M0–M3 cerrados. M4 sigue en el árbol de trabajo, sin commit de cierre. La auditoría fresca reprodujo G8 con RMS cerca 0,02638, lejos 0,00543, pared 0,00813 y silencio 0,000006; 453 snapshots. Micrófono denegado permitió caminar, V cortó la transmisión y apagar la cámara liberó la pista. Hallazgo major abierto: la rueda Q carece de pings contextuales y frases rápidas para coordinar sin micrófono. Minor: convergencia manual de ojos y acciones propias del elenco. Próximo paso: terminar esas interacciones, probarlas entre dos clientes con micrófonos denegados y pedir retest independiente. M5–M7 y la verificación final desde clon limpio siguen pendientes. No se hizo push ni despliegue.

M4 cerrado. Con los dos micrófonos denegados, dos clientes compartieron el ping al ladrillo en su posición física, ayuda, pedido de cemento, gesto, grito y risa de La Tota. E + clic cruzó los ojos del personaje remoto y soltar E restauró la mirada. G8 integrado aprobó tres pruebas (voz, cámara, comunicación sin micrófono), 57,21 segundos, salida 0. La revisión independiente reprodujo los flujos sin blocker ni major. Se explicitó Q + clic en el aviso de permiso denegado. Ambas capturas abiertas y revisadas. G5 volvió a pasar con ocho actores y 0,00316 m de error. Se corrigieron ambos minor de lanzamiento de M1 y las cinco pruebas de física pasaron.

## M5 en curso

Próximo paso: integrar rutinas, eventos, pistas y el cuaderno con acciones en el mundo y probar su alcance en partidas.

### Verificación parcial de M5

Se agregó un galpón con techo de chapa y tres pilas de palés. La geometría visible y los colisionadores usan las mismas medidas. Una prueba de Rapier subió desde la calle hasta 2,49 m. Una segunda prueba lo hizo en navegador con WASD y espacio, y leyó la posición confirmada por el servidor al llegar arriba (x 27,98; y 2,49; z 2,71). Los bajos y la medianera siguen siendo transitables. La última repetición G6 previa al nuevo sistema de eventos dio 200/200 casas mínimas y victorias 56/42/59/43.

M5 verificado. El mazo contiene 320 líneas originales con ocho contextos y no repite una línea durante la ronda. En Chromium se observaron los 15 eventos; el teléfono entregó el sabotaje anunciado y el cuaderno persistió al cambiar de sala. Se abrieron ambas capturas. G4: ocho clientes, ocho votos y cero errores de consola. G5: 16.269 B/s en el enlace con mayor tráfico. G6 con el barrio activo: 200/200 casas mínimas, victorias 50/52/55/43 en 324,40 s. Seis pruebas de distrito comprueban también rutinas, persecución, testigos, interacción y las soluciones de los cinco misterios. El revisor independiente reprobó inicialmente la discrepancia HUD-servidor y luego confirmó su corrección tras unificar la selección. Cero blocker y major abiertos. Observó un minor de orientación del cuaderno.

## M6 en curso

Formato versión 2, migración de los seis puntos históricos, validador de alcance y galería HTTP del propio servidor. Se verificaron los dos mapas en disco con el validador y cuatro entradas inválidas fueron rechazadas por el endpoint real. Falta completar el recorrido de publicación y juego desde el editor y el retest independiente.

M6: G9 completó publicación, búsqueda, voto, reporte, reimportación y partida en dos contextos de navegador. En el mapa editado la entrada quedó en (-5,24) y una pared en z=18 detuvo al jugador a z=18,722. El disparador se mostró al acercarse. En otro recorrido se colocó un banco en La Rotonda y un farol en Pasaje del Ombú; los dos archivos distribuidos son los JSON exportados por el editor después de esas ediciones. A los 120 segundos de simulación física en el segundo barrio, las cuatro casas tuvieron 14/23/14/17 aportes. Se abrieron las dos capturas. La revisión adicional descubrió una respuesta de publicación que volvía a asociar un borrador editado a una publicación anterior. Corregido con versión del documento y número de solicitud. Pendiente retest del revisor.
M6 cerrado. Retest en Chromium: una edición durante la publicación conservó el nuevo borrador y Probar abrió la versión correcta. El punto del segundo compañero a x=46 ahora se rechaza antes de indexar la grilla. Cuatro pruebas de reglas de mapas pasaron. Cero blocker o major abiertos.

## M7 en curso

Faltan la repetición, tapa descargable, audio, tutorial, accesibilidad y moderación, medir render/memoria tras diez revanchas y cerrar en clon limpio.

### Evidencia parcial M7

Tres clientes verificaron que dos votos distintos expulsan al tercero y los demás permanecen conectados. El nombre ofensivo de prueba apareció reemplazado por Vecino. El menú de producción se habilitó en 1655 ms en un navegador nuevo. Primera medición G10 a 1080p con ocho actores y cuatro obras completas: 286 dibujos, 120588 triángulos; tras diez revanchas, heap 14,19 a 14,74 MiB, 45 texturas estables. Se está repitiendo con los últimos efectos y materiales. FPS, percepción del audio y diversión siguen en PLAYTEST.md.

## Entrega completada

M7 y M0–M7 cerrados. El clon limpio de 86eeb4e inició una partida desde los comandos del README. G1–G11 pasaron con exit 0 después del último cambio de código. Salida completa en VERIFICACION-FINAL.txt; tabla, resultados y limitaciones en INFORME-FINAL.md. El revisor final de contexto nuevo dejó cero blocker, cero major y dos detalles menores de atajos. Se abrieron las capturas finales en ambos tamaños. Para reproducir: npm install, npm run dev o npm run verify. El playtest de personas está en PLAYTEST.md.
