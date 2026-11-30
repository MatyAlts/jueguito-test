# Informe de Vecinos en Obra

## Una vuelta por el barrio

Hasta ocho vecinos se reparten en cuatro parejas. Un jugador solo puede completar la partida con siete bots. La mañana alcanza para aprender a cargar materiales y elegir la obra. Por la tarde hay entregas, compras fiadas y peleas por las herramientas. De noche abren las apuestas del súper. Las parejas compiten por la tasación o intentan cobrar una inauguración manteniendo servicios, puerta e invitado durante la fiesta.

Se puede hablar por proximidad, abrir la rueda de avisos sin micrófono, seguir pistas hasta un secreto, leer el cuaderno en otra partida o construir otro barrio en Modo Municipio. Los puntos de entrada, los cuerpos sólidos y los disparadores de un mapa publicado se usan en la sala que abre el enlace.

## Probarlo en red local

Desde la raíz, ejecutá `npm install` y `npm run dev` con Node 22.14 o posterior. En la computadora anfitriona, abrí el cliente por la dirección local de red y elegí Entrá al barrio. Copiá la invitación desde la pausa. Cada jugador abre el enlace, elige nombre y pareja. El anfitrión inicia la partida. Para voz y cámara en otras computadoras, la URL debe usar HTTPS con un certificado que acepten los equipos. El README explica cómo pasarle a Vite el certificado y la clave.

## Evidencias del recorrido

| Hito | Criterio comprobado | Evidencia |
| --- | --- | --- |
| M0 | Arranque limpio y verificador con fallo honesto ante gates incompletos | Primer clon con npm install y dev, /health y respuesta web. Registro en PROGRESS.md. |
| M1 | Dos jugadores interactúan mediante movimiento, cara y objetos físicos | G3 y pruebas de física. Texto frontal y trasero con más de 99,9 % de coincidencia. Diversión en PLAYTEST.md. |
| M2 | Partida completa, tasación y revancha | G4 con ocho navegadores, ocho votos y reinicio. G5 con pérdida de conexión y recuperación del mismo asiento. |
| M3 | Sabotajes reparables, comercio físico y balance | G7 y simulación de 200 partidas G6. |
| M4 | Audio espacial y expresión sincronizada con alternativa sin micrófono | G8 mide señal recibida, atenuación, boca, consentimiento y ping con dos micrófonos denegados. |
| M5 | Barrio, eventos, habitantes y secretos alcanzables | Las pruebas del distrito cubren cinco misterios. Un navegador vio los quince eventos. Otro siguió el recibo del teléfono y conservó el secreto en otra sala. |
| M6 | Un mapa creado en el editor se publica y se juega | G9 publicó, buscó, descargó y jugó un mapa. Verificó la entrada editada, el contacto con la medianera y el aviso declarado. |
| M7 | Diario, repetición, tutorial, accesibilidad y presupuesto gráfico | Chromium descargó la tapa PNG y decodificó el WebM con una sola pista de video. G10 recorrió diez vistas con ocho actores y midió diez revanchas reales. |
 
Capturas de cada hito en [capturas](capturas/). Las dos resoluciones de M5 muestran el teléfono y el cuaderno. Las de M6 muestran el plano municipal y el barrio abierto desde el editor.

## Decisiones y limitaciones

La sala es la autoridad para la física, el dinero, la tasación y los secretos. El navegador predice el movimiento. La voz usa WebRTC en malla y la cámara procesa las imágenes en el equipo. Los mapas comparten el esquema y el validador de jugabilidad entre editor y servidor. Las decisiones y sus alternativas están en DECISIONS.md.

La entrega apunta a escritorio con teclado y mouse. Para voz entre redes distintas puede hacer falta TURN. La galería depende del disco del servidor que la aloja. La timba usa moneda ficticia y se puede desactivar. El ejecutable histórico permanece en el historial de Git. El contenedor Docker queda sin certificación de ejecución en esta máquina.

## Pruebas humanas y próximos pasos

PLAYTEST.md detalla cómo medir tasas de cuadro con GPU integrada real, comparar inteligibilidad y dirección de la voz entre equipos, reconocer gestos de un rostro real y observar si dos jugadores nuevos entienden los controles, se ríen y quieren revancha.

1. Convocar cuatro parejas nuevas y observar una partida completa en sus equipos. Registrar cuándo una broma se entiende y cuándo una mecánica interrumpe la cooperación.
2. Probar el transporte de voz entre redes domésticas distintas con TURN y medir tasa de conexión, cortes e inteligibilidad.
3. Preparar la operación de salas y galería con persistencia respaldada, métricas de sesión y revisión de reportes antes de abrirlas a público.

## Revisión final y recortes

El subagente de revisión, con contexto nuevo, probó la entrada, los ajustes, la pausa, el modo foto, la tapa y el video en Chromium. Siete pruebas de M7 pasaron en su corrida. Hallazgos abiertos: cero blocker, cero major. Dos minor documentados: el movimiento en modo foto conserva WASD al reasignar las teclas de juego; el aviso de permiso de micrófono denegado conserva Q. La rueda dentro del juego sí indica la tecla elegida.

La cámara chusma mantiene estados en memoria. El video se codifica solo al pedir la exportación; la pista de video fue decodificada en Chromium. El diario usa fotografías de la partida y nombres de los jugadores. En este corte hay dos mapas distribuidos, cuatro parcelas y ocho plazas. Los lugares libres se cubren siempre con bots. La galería de archivos funciona en el servidor del juego; la integración de Steam queda documentada para una futura edición de escritorio.

En la instalación limpia, npm informó cinco vulnerabilidades transitivas (una moderada y cuatro críticas). Queda pendiente evaluar avisos y actualizaciones de dependencias antes de distribuir el juego públicamente.

## Corrida de entrega

Código verificado: 86eeb4e. Se clonó sin compartir el árbol local ni node_modules. Desde la raíz del clon, npm install instaló las dependencias y npm run dev sirvió el juego en http://localhost:5173. Chromium entró a la sala H23D2H y arrancó una partida corta con ocho actores. Después se ejecutó npm run verify. Los once gates aprobaron con código 0. La salida íntegra está en [VERIFICACION-FINAL.txt](VERIFICACION-FINAL.txt).

La descarga de producción sumó 9.561.713 B gzip y el menú quedó disponible en 1.649 ms. Las 200 partidas terminaron con casa mínima, con victorias 43/54/54/49. La reconexión con 156 ms de RTT dejó 3,16 mm de error. Con ocho actores y obras completas en diez vistas a 1080p, se midieron 201 llamadas y 119.592 triángulos como máximos. Después de diez revanchas el heap tras GC fue de 15,20 MiB, con 111 geometrías y 47 texturas. El PNG del diario pesó 298.175 B. El WebM fue decodificado a 1366×768 con una única pista de video.
