# ODD-11 · Sonido y música sintetizados

- Modo: ODD, confirmado por el usuario el 2026-12-13.
- Rama: `odd-11-sonido`, desde `main` (`98971d8`).
- Pedido: «sigamos con el sonido».
- Decisiones del usuario:
  - Efectos sintetizados pero mejores, sin archivos de audio.
  - Música de cumbia de barrio compuesta por código.
  - Sin maqueta, porque no hay cambios visuales.

## Cambios
- **Sintetizador** (`apps/client/src/feel/audio/synth.ts`):
  - Ruido blanco, rosa y marrón filtrado con envolvente, para pasos, golpes, roces y lluvia.
  - Tonos con filtro y vibrato.
  - Campanas FM, para la caja, las monedas y la campana.
  - Cuerdas pulsadas Karplus-Strong guardadas por nota, para la guitarra.
  - Lazos de ruido para el ambiente.
- **Efectos** (`audio/effects.ts`), 25 recetas:
  - Movimiento: pasos (calle y madera del súper), salto, aterrizaje, manotazo, revoleo.
  - Obra: clic de la ruedita que sube de tono con el avance, martillazos al colocar, se cortó.
  - Golpes y bromas: porrazo con silbido, taser, ganso, pato, bocina, mecha.
  - Plata y premios: caja de Tito, monedas, ruleta frenando, premio o nada, logro.
  - Partida: campana, aviso, trombón triste y fanfarria de la tasación.
- **Música** (`audio/music.ts`):
  - Secuenciador de semicorcheas con güiro, bombo, bajo con la anticipación de la cumbia, tumbadora, cencerro, rasguido y acordeón.
  - Temas distintos para la sala previa, la mañana, la tarde, la noche (en menor), la tasación y la fiesta de inauguración. El cambio entra en el próximo compás.
- **Ambiente** (`audio/ambience.ts`):
  - Pájaros de día; grillos y algún perro de noche.
  - Tránsito lejano, más bajo adentro del súper.
  - Lluvia con gotas en el evento de lluvia.
- **`soundscape.ts`**, misma interfaz que antes, más `play`:
  - Cada efecto se ubica a izquierda o derecha y se oye más bajo y apagado cuanto más lejos está.
  - Un compresor suave junta todo y evita la saturación.
  - Disparadores nuevos: ruedita (clic y corte), monedas al cobrar, caja al pagar, resultado de la ruleta, taser (`zap`), logros, fanfarria si gana tu pareja y fiesta.
  - Los subtítulos con dirección siguen. Se agregaron etiquetas nuevas, y solo los sonidos repetitivos propios (pasos, aterrizaje, clic, monedas) van sin subtítulo.

## Verificación
- typecheck, lint y build: aprobados. `tests/rules`: 138 de 138.
- `m7/experience`: suena, los subtítulos aparecen y con volumen 0 queda en silencio.
  - Detectó que el subtítulo «Salto» había desaparecido; corregido.
  - `m7/pause-menu` y la prueba de voz de G8 (el sonido baja cuando alguien habla): aprobadas.
- Muestras para escuchar, generadas con el mismo código (WAV normalizados, fuera del repositorio por peso): `knowledge-base/entrega/ODD-11-sonido/` tiene `musica-*.wav` (16 s por tema) y `efectos.wav` (las 25 recetas en orden, una cada 1,4 s).
- Sin saturación: los picos en el juego quedan entre 0,13 y 0,36 antes del volumen general.
- No verificado: cómo suena. Quien lo programó no puede escucharlo; lo tiene que escuchar el usuario.

## Pendiente
- Escucharlo y ajustar el volumen de cada parte y el carácter de los temas.
- PR o merge a main.
