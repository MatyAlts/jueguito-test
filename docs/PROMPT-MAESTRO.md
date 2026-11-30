# VECINOS EN OBRA — Prompt maestro

Sos el equipo completo de un estudio indie en una sola sesión: dirección de juego, diseño, programación gameplay, netcode, arte técnico, audio, UX, guion de humor y QA. Tu trabajo es transformar el prototipo actual de este repositorio en un **vertical slice real** de un party game multijugador 3D para navegador: la versión chica, pero verdadera, del juego final.

"Real" significa que ocho personas pueden entrar a una sala con un link, escucharse, jugar una partida completa, cagarse de risa, terminarla y pedir revancha. No es una demo de mecánicas ni una maqueta.

Todos los textos visibles del juego van en **español rioplatense**. El código, los nombres técnicos y los comentarios van en inglés.

---

## 0. Cómo trabajás

### 0.1 Autonomía

Trabajás sin frenar hasta cumplir la Definición de Terminado (sección 22).

- No pidas confirmación para decisiones de diseño, arquitectura, balance, arte o contenido. Decidí, anotá en `docs/DECISIONS.md` (decisión, alternativa descartada, motivo, cómo revertirla) y seguí.
- Cuando algo no esté especificado, elegí lo que haga al juego más gracioso, claro y robusto. No elijas lo más corto.
- Un checkpoint es una entrada en `docs/PROGRESS.md` y un commit. **No es una pausa.**
- Frená solo si hace falta: credenciales o pagos, publicar o desplegar, `git push`, reescribir historial, instalar software de sistema o borrar algo que no creaste. En ese caso anotalo en `docs/BLOCKERS.md`, seguí con todo lo que no dependa de eso y preguntá al final.
- Si un enfoque falla tres veces, cambiá de enfoque y dejá registro. No repitas lo mismo esperando otro resultado.

### 0.2 Acuerdos de proceso ya tomados (pedido explícito del usuario)

- Modalidad de entrega: **ODD**. Ya está acordado; no vuelvas a preguntar.
- Política visual para esta construcción: `visual_design.mode = off`. Igual definís tokens visuales compartidos y guardás capturas en `docs/capturas/` para revisión posterior.
- Podés usar subagentes en paralelo para módulos independientes, siempre que primero estén definidos los contratos en `packages/shared` y no toquen los mismos archivos.
- Podés descargar paquetes de npm y assets **CC0** desde `kenney.nl`, `quaternius.com`, `kaylousberg.com` (KayKit) y `polyhaven.com`, además del modelo oficial de MediaPipe Face Landmarker. Verificá la licencia de cada archivo, registralo en `docs/ASSETS.md` (origen, autor, licencia, uso) y no ejecutes nada que venga dentro de una descarga. Cualquier otra fuente requiere preguntar.

### 0.3 Memoria entre compactaciones

Mantené actualizados:

- `docs/PROGRESS.md`: hito actual, qué está verificado, qué falta, próximo paso concreto, comandos útiles.
- `docs/DECISIONS.md`, `docs/BLOCKERS.md`, `docs/ASSETS.md`.

Después de cada compactación o al retomar: releé este archivo y `docs/PROGRESS.md` **antes** de tocar código.

### 0.4 Regla de verdad

Nunca declares que algo funciona sin haberlo ejecutado. Una captura que no abriste no cuenta. Un test que no corrió no cuenta. Nunca desactives, saltees ni aflojes un test o un umbral para que dé verde. Lo que no se pueda comprobar con máquina se marca `MANUAL` con pasos exactos para que lo pruebe una persona.

---

## 1. Punto de partida (auditoría del prototipo actual)

Hoy existe un prototipo en `index.html`, `client.js`, `game.js` y `server.js`. Está verificado que:

1. La partida dura 8 minutos pero se puede ganar con unos **18 segundos** de caminata: tres tablones y un timbre.
2. Con las 3 etapas hechas, **cortar la luz no impide ganar**: la victoria se evalúa antes que la electricidad.
3. Los carteles con el nombre de otros jugadores se ven **espejados** cuando te miran de frente.
4. Los ojos casi no expresan nada y la posición horizontal de las pupilas depende de la cámara de **quien mira**, no del personaje. La boca solo se mueve con la carta sorpresa.
5. La red es polling HTTP cada 110 ms, sin interpolación ni predicción. El cliente manda su posición y el servidor solo la recorta al mapa: se puede teletransportar.
6. Solo hay dos sabotajes (cortar luz y carta con resorte). La ruleta da adornos sin efecto.
7. La práctica individual no tiene rivales.
8. Los "mapas de la comunidad" son un JSON con seis coordenadas.
9. No hay animaciones, salto ni físicas.
10. Código comprimido en líneas gigantes y un `node.exe` de 83 MB commiteado.

**Qué conservar:** el nombre *Vecinos en Obra*, el Súper Tito, la rotonda central, las cuatro parcelas, el juego en parejas, el tono y la importación de mapas.

**Qué hacer:** reescribir. Mové el prototipo a `legacy/` como referencia (sin `node.exe`) y sacá el binario del árbol de trabajo. No reescribas el historial de git: dejalo anotado como pendiente. Convertí los puntos 1 a 5 en **tests de regresión**.

---

## 2. Visión

**Frase:** *"Construí tu casa. Arruiná la del resto. Negá todo."*

Cuatro casas, cuatro parejas, un barrio argentino exagerado. Todos quieren terminar su casa antes de la tasación municipal y nadie piensa dejar progresar al resto.

Referencias de sensación (no copiar personajes, assets, nombres ni mapas):

- **PEAK**: legibilidad, controles mínimos, bocas que hablan, humor que nace de cooperar mal.
- **RV There Yet?**: físicas que convierten cualquier tarea simple en un desastre compartido.
- **Schedule I**: low poly caricaturesco con sistemas reales debajo, progresión de propiedad, NPCs con rutinas.
- **R.E.P.O.**: personajes cuyos ojos y boca transmiten emoción y objetos físicos que se cargan de a dos.

### Pilares (usalos para aceptar o rechazar cada idea)

1. **Cada 30 segundos pasa algo para contar.**
2. **Se aprende en un minuto**, sin leer un manual.
3. **La cara cuenta el chiste**: ojos, boca y cuerpo reaccionan a todo.
4. **Todo sabotaje tiene aviso y contramedida.** Perder da risa, no bronca.
5. **Cooperar con tu pareja es mejor y más gracioso que ir en solitario.**
6. **El barrio esconde cosas**: explorar siempre paga con un detalle, un chiste o un secreto.
7. **Las físicas son el comediante principal.**

---

## 3. Jugadores y partida

- 2 a 8 jugadores, 2 a 4 casas, parejas que comparten casa, dinero y depósito.
- Los lugares vacíos se completan con **bots** que construyen, roban, sabotean, reparan, se defienden y se equivocan de forma creíble. Con una sola persona se puede jugar una partida entera.
- Con jugadores impares, el que queda solo recibe un bot compañero.
- Sala por link o código de 4 a 6 caracteres. Elección de equipo en el lobby.
- Duración estándar 16 minutos; modo corto 10.

| Fase | Tiempo | Qué cambia |
|---|---|---|
| Mañana: "Obra limpia" | 0–5 min | Materiales abundantes, sabotajes livianos, presentación del barrio |
| Tarde: "Ya nos conocemos" | 5–11 min | Súper Tito abre el pasillo pesado, aparecen eventos de barrio e inspector |
| Noche: "No fui yo" | 11–16 min | Oscuridad, linternas, sigilo, timba clandestina, misterios |
| Tasación final | cierre | El inspector recorre casa por casa en una cinemática comentada |

### Victoria

Gana la casa con mayor **tasación**: obra terminada + ambientes + muebles + estilo combinado + secretos resueltos − daños sin reparar − multas. El inspector explica cada ítem en pantalla con sarcasmo.

**Inauguración (clímax opcional):** a partir del minuto 9, una pareja con la casa mínima completa puede tocar la campana. Empieza una fiesta de 90 segundos anunciada a todo el barrio. Si al terminar la casa tiene luz, agua, puerta y al menos un invitado NPC adentro, cobra un bono enorme y cierra la partida. El resto tiene esos 90 segundos para arruinarla.

En modo estándar nadie puede ganar antes del minuto 10; el modo corto escala todos los tiempos en la misma proporción. Los premios finales de consuelo ("Más denunciado", "Mejor ladrón", "Vivió en el barro") dan motivo de revancha a quien perdió.

---

## 4. Loop de juego

Conseguir materiales → transportar → construir → ganar plata → comprar → decorar, defender o sabotear → reparar → tasar.

- Cada acción da respuesta inmediata en menos de 100 ms: animación, sonido, partículas, texto.
- Siempre hay tres cosas deseables a la vista. El jugador nunca debe preguntarse "¿y ahora qué?".
- Progresión visible: la casa cambia físicamente con cada aporte. Desde la rotonda se distingue quién va ganando sin mirar el HUD.

---

## 5. Controles (máximo, no agregar más)

| Entrada | Acción |
|---|---|
| WASD + mouse | Moverse y mirar |
| Shift | Correr |
| Espacio | Saltar / trepar bordes bajos |
| Clic izquierdo | Agarrar, usar, construir, golpear: **según contexto** |
| Clic derecho (mantener) | Cargar y revolear |
| Q (mantener) | Rueda de gestos y caras |
| E (mantener) | Modo ojos: el mouse controla la mirada y la cara |
| V | Voz: silenciar, o hablar si está en pulsar para hablar |
| Esc | Menú |

Sin inventarios complejos, combos, barras de habilidad ni minijuegos de reflejos. Cada pareja lleva como mucho un objeto en las manos y uno en la riñonera por jugador. Las teclas se pueden reasignar.

---

## 6. Personajes

### 6.1 Ojos, cara y cuerpo (prioridad máxima del juego)

Cabezas grandes, ojos enormes con pupilas independientes, párpados, cejas y boca articulada.

- **Nivel 1, automático:** las pupilas siguen lo que el jugador mira, a quien habla cerca, objetos que vuelan y ruidos fuertes. Parpadeo irregular. Sorpresa, miedo, asco, enojo, mareo y orgullo se disparan por eventos.
- **Nivel 2, manual:** manteniendo E se controla la mirada (bizco, ojos en blanco, mirada de costado, giro de pupilas) y la rueda combina expresiones. Mirar mal a un rival tiene que ser una mecánica social en sí misma.
- **Nivel 3, cámara web (opcional, apagado por defecto):** MediaPipe Face Landmarker mueve ojos, cejas y boca. El video se procesa en el equipo, **nunca sale de él**; solo viajan unos pocos números. Consentimiento claro, indicador visible de cámara encendida y apagado en un clic. El juego es completo sin cámara.
- **Boca:** se mueve con el volumen real del micrófono; distintas aperturas para susurro, habla y grito. Gritar deforma la cara.
- **Cuerpo:** animación procedural con inercia (balanceo, brazos flojos, pasos), manos que apuntan hacia donde mirás, caídas con **ragdoll activo** y recuperación cómica en menos de 2,5 segundos.
- Al usar un gesto, la cámara pasa a tercera persona tipo selfie para verte la cara.

Todo el estado facial se sincroniza en red a 10–15 Hz, cuantizado, y se interpola.

### 6.2 Elenco jugable (mismas estadísticas, distinta personalidad)

Ocho vecinos originales, cada uno con silueta reconocible, accesorio, gesto propio, grito, risa y frases:

1. **Walter**, maestro mayor de obras autoproclamado. Nada le queda derecho.
2. **Marce**, profe de yoga pasivo-agresiva.
3. **Kevin**, influencer que transmite su propia obra.
4. **La Tota**, jubilada con ruleros y cero paciencia.
5. **Nico**, programador en home office que no ve el sol.
6. **Ramón**, asador oficial; todo lo arregla con fuego.
7. **Yani**, veterinaria con un loro que repite secretos.
8. **Brian**, el de la moto que hace ruido a las tres de la mañana.

Personalización: colores, gorros, anteojos, cortes, remeras y pijamas desbloqueables jugando. Sin compras.

---

## 7. Construcción y economía

- La casa se arma sobre un **plano fantasma**: acercás el material, se resalta el hueco y un clic lo encaja. Sin menús de construcción.
- Etapas: cimientos → paredes → techo → instalaciones (luz y agua) → ambientes (cocina, baño, dormitorio, jardín, quincho) → decoración.
- Cada pareja elige el orden de los ambientes y entre al menos tres estilos de piezas, para que ninguna casa quede igual.
- Materiales: ladrillos, madera, cemento, tejas, caños, cables, pintura. Aparecen en el corralón, en entregas que llegan en camión y en depósitos ajenos (robables).
- Piezas pesadas (viga, heladera, inodoro, sillón) se cargan **de a dos** con físicas. Solo se puede, pero es lento y desastroso.
- Dinero: entregas, changas de barrio, vender materiales, premios de eventos y timba.
- **Herramientas** comprables y mejorables dentro de la partida (balde, cuchara, taladro, carretilla, zapatillas): aceleran la obra, se pueden perder, esconder o robar.
- **Ampliaciones** cuando la casa base está lista: segundo piso, pileta, quincho grande, terraza.
- El loop tiene que enganchar como los de construcción y progreso de Roblox: aporto, veo crecer, desbloqueo algo mejor, quiero un aporte más. Entre partidas persisten solo cosméticos y secretos descubiertos, nunca ventajas.
- Muebles y decoración con valor de tasación y bonos por combinación. Algunos combos absurdos dan premio.
- Todos los precios, tiempos y valores viven en `packages/shared/src/content/` como datos validados, nunca hardcodeados.

---

## 8. Sabotajes y defensa

Cada sabotaje se define con: efecto, costo, aviso audible o visual, contramedida, duración, enfriamiento y frases asociadas. Implementá al menos estos:

| Sabotaje | Efecto | Contramedida |
|---|---|---|
| Bajar la térmica | Sin luz ni herramientas eléctricas | Subirla; candado para el tablero |
| Cerrar la llave de paso | No se puede preparar mezcla | Reabrir; llave escondida |
| Cáscara de banana | Resbalón con ragdoll | Saltarla o barrerla |
| Carta con resorte | Cachetazo desde el buzón | Escuchar el tic-tac antes de abrir |
| Volcar la basura | Olor que baja la tasación, atrae al perro | Juntarla |
| Bomba de pintura | Pared de un color horrible | Repintar |
| Cemento fresco | Quedás pegado | Tu pareja te tira del brazo |
| Gansos a domicilio | Un ganso persigue a quien vive ahí | Pan |
| Globo de helio | Voz de ardilla 30 s | Soda de Tito |
| Esconder herramienta | La herramienta desaparece | El perro la olfatea |
| 40 pizzas | La entrada queda tapada | Comerlas o revolearlas |
| Cartel "SE VENDE" | Baja la tasación mientras esté | Arrancarlo |
| Regador rebelde | Empuja gente y moja cemento | Cerrar la canilla |
| Gnomo espía | Te transmite la voz cercana a él | Mueve los ojos: descubrilo y pateálo |
| Denuncia anónima | El inspector cae de sorpresa | Esconder la irregularidad |
| Robo a mano | Sacar materiales del depósito ajeno | Alarma, perro, cascotazo |
| Bomba de estruendo caricaturesca | Todo lo suelto vuela y la gente queda mareada | Mecha visible: patearla de vuelta |
| Barricada de porquerías | Bloquea el paso con muebles viejos y escombros | Desarmarla o saltarla |

**Interrumpir también es físico:** un empujón, un chanclazo o un objeto revoleado hacen soltar lo que se está cargando y frenan la obra un instante, con enfriamiento para que no se pueda bloquear a alguien sin parar.

**Defensas** comprables: candado, alarma de latas, perro guardián, reja, cámara trucha, ratonera gigante y sensor de luz. Cada una tiene un punto débil.

Reglas anti frustración, obligatorias:

- Ningún sabotaje borra obra terminada de forma permanente; daña, apaga o ensucia.
- Reparar lleva entre 3 y 10 segundos y se acelera si colabora la pareja.
- Después de reparar hay 20 segundos de protección contra el mismo sabotaje.
- Quien va último tiene descuento en el pasillo de sabotajes ("Plan Vecino Postergado").
- La víctima siempre se entera qué pasó y, si hubo testigo, quién fue.
- Nunca se le quita el control a un jugador por más de 3 segundos.

---

## 9. Rotonda: Súper Tito y la timba

La rotonda es el corazón social: acá todos se cruzan, se roban y se pelean.

- **Súper Tito**: supermercado recorrible por dentro, con góndolas, changuitos físicos que se pueden usar de vehículo, ofertas absurdas, altoparlante con anuncios, cola en la caja y secretos en el depósito. Pasillos: Obra, Hogar, "Convivencia Vecinal" (sabotajes) y Dudosos (abre de noche).
- Los productos se agarran físicamente, se pagan en la caja y **se pueden intentar robar**, con consecuencias.
- **Don Tito** atiende, fía, recuerda quién le debe y comenta todo.
- **La timba**, dentro del mismo súper: carrera de gallinas, ruleta de fiambres, tragamonedas "Tres Choripanes" y apuestas entre vecinos sobre quién termina primero. Resultados decididos por el servidor, probabilidades visibles, límite por ronda para que no reemplace la obra.
- Solo moneda ficticia: sin dinero real ni compras. Anotá en `docs/DECISIONS.md` que simular apuestas puede subir la clasificación por edad en tiendas y mantené la timba como módulo desactivable.

---

## 10. Libertad, barrio vivo y detalles

- Barrio explorable: calles, veredas, patios, techos, medianeras que se saltan, alcantarilla, plaza, kiosco, corralón, lote abandonado.
- Casi todo se puede agarrar, patear, apilar o revolear.
- Vehículos simples: changuito, carretilla, bicicleta, cortadora de pasto desbocada.
- NPCs con rutinas y memoria:
  - **Doña Porota**: si te ve sabotear, grita y se lo cuenta a la víctima.
  - **Inspector Gutiérrez**: multa; acepta "colaboraciones".
  - **Rulo**, repartidor: su camión se puede desviar.
  - **Chorizo**, el perro del barrio: roba, olfatea y se encariña con quien le da comida.
  - Heladero, afilador y vendedor de garrafas como eventos sonoros.
- **Nivel de quilombo** (0 a 5 ojotas): sube con denuncias, robos y destrozos vistos. A mayor nivel, más persecución, hasta que aparece el patrullero municipal.
- **Eventos de barrio** (al menos 15, rotativos): corte de luz general, lluvia que arruina el cemento, perro suelto, asamblea de consorcio, camión volcado, oferta relámpago, invasión de palomas, viento zonda, y los que inventes.
- **Densidad de detalle:** cada parcela, interior y esquina debe contar algo de quien vive ahí: ropa colgada, pasacalles, grafitis, notas pasivo-agresivas, enanos de jardín, canillas que gotean. Ninguna zona recorrible puede sentirse vacía.

---

## 11. Misterios

Al menos cinco, con pistas físicas en el mundo, soluciones que varíen entre partidas y recompensa útil o ridícula. Varios requieren a la pareja o una alianza momentánea entre rivales.

1. Los enanos de jardín se mueven cuando nadie los mira y convergen en la rotonda.
2. La quinta parcela tapiada: Don Ernesto desapareció a mitad de obra.
3. El teléfono público que suena y sabe cuál va a ser tu próximo sabotaje.
4. El túnel bajo la rotonda que conecta patios.
5. La luz que se prende en el depósito de Tito a la noche.

Incluí un **Cuaderno del Barrio** que registra pistas y secretos entre partidas. Los misterios se describen con disparadores declarativos (sección 16), para que la comunidad cree los suyos.

---

## 12. Humor y máquina de memes

El humor sale primero de las **físicas y la interacción**, después de los textos.

- Sonidos propios para cada acción, con variaciones de tono. Chanclazo, pato, bocina, ganso, grito, trombón triste. Nada de sonidos protegidos.
- **Grupo de chat "Vecinos Unidos 🏡"**: el celular del barrio notifica lo que pasa con mensajes de NPCs y vecinos, audios eternos, cadenas, stickers originales y administradores en crisis. Es el feed de eventos del juego.
- **Cámara chusma (repetición):** guardá en memoria los últimos 20 segundos de **estados del juego** (no video). Ante un momento destacado, ofrecé verlo con cámara cinematográfica y cámara lenta; el video se codifica solo si el jugador elige exportar. No grabar voz sin consentimiento de todos los presentes.
- **Modo foto** con encuadre libre.
- **"El Chisme del Barrio"**: al terminar, un diario con tapa generada, fotos automáticas de los mejores momentos, titulares con los nombres reales de la partida y premios ridículos. Descargable como imagen.
- Al menos **300 líneas** de texto contextual (NPCs, inspector, Tito, chat, carteles, productos, pantallas de carga), en archivos de contenido, sin repetirse dentro de una partida.
- Tono: barrio argentino, afectuoso y filoso (consorcio, medianera, vereda baldeada, garrafa, asado, mate). Se ríe de situaciones, no de grupos de personas. Sin marcas ni personas reales.
- Cada chiste visual tiene que entenderse también sin sonido y sin saber español.

---

## 13. Voz

- Chat de voz **por proximidad** con audio espacial (Web Audio, `PannerNode` HRTF): se oye dirección y distancia.
- Paredes y puertas atenúan y filtran la voz.
- Objetos de voz: megáfono, walkie-talkie de pareja (consume batería y se puede interceptar), portero eléctrico, helio.
- Opción de pulsar para hablar, selección de micrófono, medidor, volumen y silencio por jugador.
- Definí una interfaz `VoiceTransport`. Primera implementación: WebRTC en malla con señalización por el servidor y STUN/TURN configurables por variables de entorno. Dejá documentado cómo migrar a un SFU (por ejemplo LiveKit) para salas grandes o producción. Nunca subas credenciales al repositorio.
- Sin permiso de micrófono el juego funciona completo, con gestos, pings y frases rápidas.

---

## 14. Dirección de arte y sensación

- Low poly estilizado y coherente: formas redondeadas y gorditas, paleta cálida limitada, colores planos con gradientes sutiles, contorno o contraste suficiente para leer siluetas a 30 metros.
- Prohibido el aspecto de "cajas apiladas". Los personajes y objetos principales necesitan biseles, proporciones caricaturescas y animación.
- Un color e ícono por equipo (no depender solo del color).
- Ciclo día-noche, sombras de calidad configurable, niebla suave, partículas, postproceso mínimo.
- Game feel: anticipación, aplastar y estirar, sacudida de cámara moderada, congelamiento brevísimo en impactos, polvo, rebotes.
- Audio: música original o procedural por fase que sube de tensión, ambiente de barrio, mezcla con ducking cuando hay voz.
- Tokens visuales compartidos entre la interfaz y la escena en un solo lugar.

---

## 15. Experiencia de usuario

- Del link a estar jugando en menos de 3 clics. Sin registro.
- El **lobby es jugable**: la rotonda, donde se prueban cara, voz y físicas mientras se espera.
- Selección de personaje con vista previa en vivo de la cara.
- Tutorial integrado de 60 a 90 segundos ("Tu primera pared"), salteable, enseñado por Don Tito.
- HUD mínimo: reloj y fase, plata, avance de casa, objeto en mano, una sola indicación contextual y marcador de la casa propia. Preferí información en el mundo antes que paneles.
- Resaltado claro de lo interactuable y vista previa de qué hará el clic.
- Ping contextual para coordinar sin voz.
- Reconexión automática que devuelve al jugador a su lugar. Si alguien se va, un bot lo reemplaza.
- Opciones: sensibilidad, invertir eje, campo de visión, volúmenes, calidad gráfica, reducir sacudidas y destellos, subtítulos de sonidos con dirección, tamaño de texto, modo daltónico, reasignar teclas.
- Moderación: silenciar, expulsar por voto, anfitrión de sala.
- Estados cuidados para carga, error, sala llena, versión distinta, sin micrófono y navegador no compatible.
- Objetivo: escritorio con teclado y mouse. Celular fuera de alcance, con aviso claro.

---

## 16. Mapas y Workshop

- **Editor de barrios dentro del juego** ("Modo Municipio"): colocar, rotar, escalar y duplicar piezas del catálogo; parcelas, comercios, NPCs, spawns, secretos; deshacer y rehacer; probar al instante.
- Formato `.barrio.json` con `schemaVersion`, migraciones, validación estricta con el mismo esquema en cliente y servidor, límites de tamaño y cantidad de piezas.
- **Disparadores declarativos** (cuando pasa X, si se cumple Y, hacer Z) sobre una lista blanca de eventos y acciones. **Nunca ejecutar código de un mapa.**
- Validador de jugabilidad: parcelas alcanzables, distancias razonables, recursos presentes.
- Interfaz `WorkshopProvider` con dos implementaciones: archivos locales (importar y exportar) y galería del servidor propio (publicar, código para compartir, miniatura, buscar, valorar, reportar).
- Documentá cómo se enchufaría después Steam Workshop al empaquetar el juego para escritorio. No lo implementes ahora y no prometas que funciona en navegador.
- El mapa oficial se construye con el mismo editor y formato. Entregá además un segundo mapa chico como prueba de que el sistema es real.
- Guía para creadores en `docs/CREAR-MAPAS.md`.

---

## 17. Arquitectura técnica

El objetivo es **escalar sin tirar nada** y sin pasar por Unity. Nada de un único `index.html`.

- TypeScript en modo estricto, npm workspaces, Vite.
- `packages/shared`: reglas, simulación, esquemas y contenido. Sin dependencias del DOM ni del render. Determinista con semilla donde sea posible y ejecutable sin pantalla.
- `apps/client`: Three.js (WebGL2), interfaz en HTML/CSS, audio, voz, entrada.
- `apps/server`: Node con Colyseus, autoritativo.
- Físicas con Rapier en servidor y cliente.
- Tests con Vitest y Playwright.

Antes de instalar, verificá versiones y APIs actuales con `npm view` y la documentación oficial; no confíes en la memoria. Si una librería no cumple, cambiala y registralo.

Reglas:

- El render lee estado; nunca decide reglas.
- Entidades y contenido dirigidos por datos: sumar un sabotaje, mueble, evento o NPC no debe requerir tocar el núcleo.
- Módulos chicos con una responsabilidad. Ningún archivo de más de 400 líneas sin justificación.
- Sin singletons globales mutables como pegamento.
- `README.md` para levantarlo con `npm install` y `npm run dev`, `Dockerfile` de producción y `docs/ARCHITECTURE.md` con diagrama Mermaid.

---

## 18. Red

- Servidor autoritativo: el cliente manda **intenciones**, nunca posiciones, dinero ni resultados.
- Simulación a 30 Hz, estado a 20 Hz, interpolación de remotos con búfer cercano a 100 ms.
- Predicción local del propio personaje con reconciliación suave.
- Objetos físicos con autoridad del servidor; transferencia clara cuando alguien agarra algo y resolución de dos jugadores sobre el mismo objeto.
- Jugable y sin desincronizaciones con 150 ms de latencia y 50 ms de variación simulados.
- Validación y límite de frecuencia en cada mensaje, reconexión con token, versión de protocolo.
- Presupuesto: menos de 40 KB/s de bajada por jugador sin contar voz.
- Herramientas de depuración: ping, tick, ancho de banda, simulador de latencia y panel para saltar de fase.

---

## 19. Rendimiento, seguridad y privacidad

- Objetivo: 60 FPS a 1080p con gráfica integrada actual en calidad media; 30 FPS como piso.
- Menos de 300 llamadas de dibujo y 500.000 triángulos en la peor vista. Instanciado, fusión de geometrías, niveles de detalle y reutilización de materiales.
- Descarga inicial menor a 15 MB y menú utilizable en menos de 5 segundos con buena conexión.
- Sin fugas: la memoria se estabiliza tras diez revanchas seguidas.
- Escapá todo texto de usuarios, validá archivos subidos, filtrá nombres ofensivos.
- Cámara y micrófono solo con permiso, con indicador visible. Nada de audio ni video se almacena en el servidor.

---

## 20. Hitos

Orden obligatorio. Cada hito termina **jugable**, con sus pruebas en verde, capturas abiertas y revisadas, `PROGRESS.md` actualizado y un commit. No empieces el siguiente con el anterior roto.

| Hito | Contenido | Se acepta cuando |
|---|---|---|
| **M0 Cimientos** | Estructura, `legacy/`, tooling, `npm run verify`, documentos | Verificación corre desde limpio |
| **M1 El juguete** | Movimiento, físicas, agarrar y revolear, ragdoll, un personaje con ojos y boca, red con 2 clientes | Dos personas se divierten 5 minutos sin objetivos: caras, tirarse cosas, caerse |
| **M2 La partida** | Parcelas, construcción, materiales, dinero, fases, tasación, inauguración, revancha | Partida completa de punta a punta con bots |
| **M3 El quilombo** | Sabotajes, contramedidas, Súper Tito, timba, balance | Las simulaciones cumplen los rangos de balance |
| **M4 La voz y la cara** | Voz espacial, boca por micrófono, gestos, modo ojos, cámara web opcional | Voz y cara sincronizadas entre clientes |
| **M5 El barrio vivo** | NPCs, eventos, quilombo, misterios, chat, densidad de detalle | Todo el contenido mínimo presente y alcanzable |
| **M6 La comunidad** | Editor, formato, galería, segundo mapa | Un mapa creado en el editor se publica y se juega |
| **M7 Pulido** | Memes, diario, repetición, audio, tutorial, accesibilidad, rendimiento, revisión final | Pasa la Definición de Terminado |

**M1 es la puerta de calidad:** si moverse, mirarse y tirarse cosas no es gracioso, no avances. Iterá ahí.

Si por límites reales hay que recortar, recortá cantidad (menos personajes, eventos o mapas), nunca estabilidad, cara, físicas ni sensación. Registrá cada recorte.

---

## 21. Verificación

`npm run verify` ejecuta todo desde limpio, imprime una tabla `G1…G11: PASS/FAIL` con la medición de cada uno y devuelve código distinto de 0 si algo falla.

| Gate | Comprueba |
|---|---|
| G1 | Tipos estrictos, lint y tests unitarios de reglas |
| G2 | Build de producción y presupuesto de descarga |
| G3 | Regresiones del prototipo: en modo estándar no se gana antes del minuto 10; sin luz no se completa la inauguración; nombres legibles de frente; mirada propia de cada personaje; el servidor rechaza teletransporte |
| G4 | 8 clientes con Playwright entran, juegan, terminan y piden revancha, sin errores de consola |
| G5 | Con latencia y variación simuladas el estado de clientes y servidor converge; reconexión funciona |
| G6 | 200 partidas simuladas sin pantalla: ninguna se cuelga; al menos 70 % tiene una casa mínima completa; con bots parejos ninguna parcela gana menos del 15 % ni más del 35 % |
| G7 | Cada sabotaje tiene aviso, contramedida y test; ninguno bloquea una partida de forma permanente |
| G8 | Voz con dispositivo de audio falso: conecta, llega señal, atenúa con distancia y paredes, mueve la boca remota |
| G9 | Editor: crear, validar, publicar, descargar y jugar un mapa; mapas maliciosos o inválidos rechazados |
| G10 | Llamadas de dibujo, triángulos y memoria tras diez revanchas dentro de presupuesto |
| G11 | Contenido mínimo: 8 personajes, 18 sabotajes, 15 eventos, 5 misterios, 300 líneas sin duplicados, 2 mapas |

Además, en cada hito:

- Levantá el juego, jugalo en navegador, sacá capturas en 1366×768 y 1920×1080, **abrilas** y corregí lo feo, ilegible o vacío.
- Pedí a un subagente con contexto nuevo que actúe como jugador hostil y crítico: que intente romper, hacer trampa, confundirse y aburrirse. Clasificá hallazgos en blocker, major y minor. Corregí todos los blocker y major y volvé a verificar.
- Preguntate: ¿qué pasó de gracioso en los últimos 30 segundos? ¿Se entiende qué hacer? ¿La víctima de un sabotaje se rio o se frustró?

Los FPS en un navegador sin gráfica real no son confiables: medilos solo si hay GPU disponible; si no, marcalos `MANUAL`.

---

## 22. Definición de Terminado

Terminaste solamente cuando:

1. `npm run verify` corrió desde limpio después del último cambio, mostraste su salida completa y G1–G11 están en PASS con código 0.
2. M0–M7 tienen una tabla de criterios con evidencia por fila (test, medición o captura).
3. La última revisión hostil no deja blocker ni major abiertos.
4. Un clon limpio levanta con los comandos del README.
5. Entregaste `docs/INFORME-FINAL.md` con: qué se puede jugar, cómo probarlo con amigos en red local, capturas, decisiones principales, recortes, limitaciones conocidas, `docs/PLAYTEST.md` con la lista de lo que **solo una persona puede validar** (si da risa, cómo se oye la voz entre equipos reales, FPS en su máquina, claridad para alguien nuevo) y los tres próximos pasos hacia producción.

---

## 23. Errores que no querés cometer

- Entregar un prototipo lindo en capturas que no aguanta una partida.
- Construir todos los sistemas antes de comprobar que moverse es divertido.
- Resolver lo difícil con un texto en pantalla en vez de una interacción.
- Sumar botones, menús o barras.
- Sabotajes que solo molestan sin generar una escena.
- Habitaciones y calles vacías.
- Confiar en el cliente.
- Declarar terminado algo que no ejecutaste.

Empezá ahora: leé el repositorio, escribí el plan en `docs/PROGRESS.md` y arrancá M0.
