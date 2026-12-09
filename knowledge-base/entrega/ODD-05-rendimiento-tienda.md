# ODD-05 · Tirones al girar la cámara y tienda ordenada

- Modo: ODD, confirmado por el usuario el 2026-12-09.
- Rama: `odd-05-rendimiento-tienda`, sobre `odd-04-movilidad-ruleta-taser` (`5af1c4d`), porque la tienda ya no tiene la ruleta. Sin commit todavía.
- Maqueta: `Decision: yes`, aprobada por el usuario el 2026-12-09 (`ODD-05-mockups/`). Verificación visual: aprobada (`ODD-05-mockups/verify/`).

## Pedido
1. «Mejorar los lagazos o que se tilde». Síntoma: la imagen se traba, sobre todo al girar la cámara.
2. «Que la tienda esté mejor diseñada y organizada». Problemas: cuesta encontrar las cosas y es incómodo moverse.

## Tirones: diagnóstico (2026-12-09)
Medido con Chromium sin ventana sobre la GPU real (Intel Iris Xe, ANGLE D3D11), 1600×900, en una partida con 8 vecinos. El script temporal giraba la cámara con eventos de mouse y medía cada cuadro, con el perfilador de CPU de Chrome prendido.
- Antes: el cuadro normal ya iba a 16,7 ms (60 FPS). Cada tanto había trabas de 100 a 530 ms, también con la cámara quieta.
- Causa 1: three.js compilaba el shader de un material la primera vez que lo dibujaba. En esta GPU un shader tarda hasta 430 ms (`getProgramInfoLog` en `onFirstUse`). Pasaba al girar hacia algo nuevo y al sacar la foto de los destacados.
- Causa 2: la foto automática de los destacados (`highlights/director.ts`) hacía 14 rayos contra todos los triángulos del barrio. Los modelos del barrio están unificados en mallas gigantes, así que cada foto tardaba 84 a 177 ms.
- Causa 3: la foto leía los píxeles de la GPU de forma sincrónica.

## Tirones: cambios
- `apps/client/src/warmup.ts` (nuevo): cuando cambia la cantidad de objetos de la escena, incluidos los ocultos, como el propio vecino que solo aparece en fotos, sube las texturas nuevas y llama a `renderer.compileAsync`. La GPU compila en paralelo con `KHR_parallel_shader_compile`.
- La foto se dibuja en una imagen y no en pantalla, y para three.js eso es otra variante de shader. `director.warm()` la compila también, con el destino de la foto puesto.
- `director.ts`: el encuadre prueba los rayos contra las cajas de colisión del barrio (`layout.solids`) en vez de los triángulos, y la foto lee los píxeles con `readRenderTargetPixelsAsync`.
- `main.ts`: `renderer.debug.checkShaderErrors` queda solo en desarrollo, porque revisar el log frena hasta que termina la compilación.
- `performance.ts`: la sonda `?debug=render` informa también la cantidad de programas (`programs`).

## Tirones: verificación
- Después, en tres corridas de 20 s (quieto, girando dos veces, quieto), el cuadro más largo fue de 33–50 ms (a lo sumo un cuadro perdido). Ninguno pasó de 50 ms y la cantidad de shaders quedó fija en 64 durante toda la medición.
- typecheck y lint aprobados; `tests/m7/highlights.test.ts` (foto, repetición y video) pasa.
- Los scripts de medición eran temporales y se borraron. Para repetir la medición: con `startGame` y `launchBrowser(["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"])` de `tests/helpers/runtime.ts`, entrar con `?debug=render`, medir los intervalos de `requestAnimationFrame` mientras se mandan `mousemove` con `buttons:1` al canvas y prender el perfilador de CPU de Chrome. El código de la página se pasa como texto, porque tsx le agrega `__name` a las funciones.

## Tienda: implementada según la maqueta aprobada
- `content/shop.ts`: `SHOP_SECTIONS` (seis secciones con nombre, color, ubicación, orientación y productos ordenados por precio) y `checkout`. Las estaciones salen de ahí, con `section` y `facing`.
- Orden de lectura: parado frente a cualquier góndola se lee de barato a caro, de izquierda a derecha. Por eso la pared izquierda y el lado de atrás de la isla van en orden inverso en coordenadas.
- `store.ts`: las góndolas y los carteles de precio miran a su pasillo, con un canto del color de la sección. Se agregaron respaldos contra las paredes, la isla baja, las franjas en el piso, seis carteles colgados de doble cara, la caja a la izquierda de la puerta y el pizarrón «¿Qué buscás?» en la vereda. Se sacaron el poste y los tres carteles viejos.
- `content/movement.ts`: se sacó el sólido del poste. `district.ts` (evento «sale») usa `checkout` en lugar de (2,25; 1,65).
- Las góndolas siguen sin sólido, como antes. Los bots no necesitan rutas nuevas: adentro caminan derecho a su estación.
- Pruebas: `tests/rules/shop-layout.test.ts` (nueva) controla que cada producto esté una sola vez y en su sección, que cada sección vaya de barato a caro, que cada estación se alcance desde su pasillo, que los pasillos midan 1,7 m o más, que la entrada esté libre y el orden de lectura. Se ajustaron `physics.test.ts` (sin el poste se entra y se frena en la pared del fondo) y `district.test.ts` (usa `checkout`).

## Verificación final (2026-12-09)
- typecheck y lint aprobados.
- `tests/rules` + G7: 172 de 173. Falla «rotates the complete event deck…» de `district.test.ts` por tiempo: tarda 6–7 s con la máquina cargada y el límite es 5 s. Sola pasa en 1 s. **La misma prueba falla igual sobre el código de ODD-04 sin estos cambios** (se comprobó con `git stash`), así que es la carga de la máquina y no esta entrega.
- `tests/m7/highlights.test.ts` pasa.
- G10, segunda corrida: los bots terminaron las cuatro casas y la memoria quedó estable en diez revanchas. Pero la vista más cargada llegó a 338 llamadas de dibujo, contra un límite de 300. La causa eran las dos ruletas de ODD-04 (unas 35 mallas por puesto, 20 de ellas lamparitas), que no se habían medido con G10, más las franjas nuevas de la tienda.
- Arreglo: las piezas fijas de cada puesto y la rueda se juntan con `batchNeighborhood`; las lamparitas pasan a un `InstancedMesh` con color por instancia, de 35 a 7 llamadas por puesto; y las franjas del piso son opacas y se juntan con los muebles.
- G10, tercera corrida: aprobada, con 273 llamadas en la vista más cargada. Una captura de la ruleta después del cambio se ve igual que antes.

## Pendiente
- Prueba manual del usuario: la sensación al girar la cámara en su equipo y moverse por la tienda nueva.
- PR.
