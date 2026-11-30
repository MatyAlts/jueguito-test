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
