# Maquetas ODD-08 · Vecino con más detalle y ruedita para colocar

Design system revision: 1
Decision: yes (2026-12-10)
Approval: approved (2026-12-10, by user)
Preview: rendered (2026-12-10, `previews/`, 390×844 y 1440×900)
Visual verify: passed (2026-12-10, `verify/`)

Para verlas hace falta un servidor local porque cargan three.js como módulo:
`python -m http.server 8093 --directory jueguito-test` y abrir
`http://localhost:8093/knowledge-base/entrega/ODD-08-mockups/personaje.html`.

## Pantallas

| Archivo | Estado | Qué muestra |
|---|---|---|
| `personaje.html` | `?pose=` quieto, caminar, correr, salto, saludar, aplaudir, pulgar, cumbia, festejar, robot | El muñeco de hoy al lado del propuesto, animados. `?angle=0.45` lo deja quieto de tres cuartos. |
| `ruedita.html` | `#inicio` | Colocando con la casa recién empezada: 3 s. |
| | `#avanzada` | Casa con la base completa o mejoras: 5 s. |
| | `#listo` | Material colocado: la ruedita se completa en verde con el aviso de avance. |
| | `#cortado` | Te alejaste o te pegaron: la ruedita se pone roja y el material sigue en la mano. |
| | `#rival` | Otro vecino colocando: ruedita chica arriba de su cabeza, visible para todos. |

`rig.js` arma los dos muñecos con las mismas piezas que `apps/client/src/avatar.ts` (elipsoides en articulaciones); el propuesto pasaría casi tal cual al juego.

## Reglas propuestas

- Colocar: apretás **E** una vez en la zona de la obra con el material correcto. La ruedita se llena sola.
- Tarda 3 s con la base en 0 % y sube de forma pareja hasta 5 s con la base completa; las mejoras tardan 5 s.
- Se corta si salís de la zona, te pegan, te dan con el taser, soltás o tirás el material. El material no se pierde.
- Lo cuenta el servidor, así nadie lo puede saltear. Los bots esperan la ruedita igual que los jugadores.
- Mientras colocás podés mirar alrededor, pero si caminás fuera de la zona se corta.
- Cuerpo: cuello, torso que gira aparte de la cadera, codos, muñecas, dedos y pulgar, rodillas, tobillos y botines con suela. Sigue siendo un solo dibujo por vecino.
- Prendas: las de mano siguen al antebrazo y el calzado sigue al pie.

## Verificación visual (2026-12-10)

Con los módulos reales del cliente (`/src/placing.ts` y `/src/avatar.ts` servidos por Vite):

| Pantalla | Captura | Resultado |
|---|---|---|
| Ruedita colocando, 1440×900 y 390×844 | `verify/ruedita-running-*.png` | Igual a la maqueta: anillo ámbar, inicial del material, segundos y cartel; ruedita chica con nombre sobre otro vecino. |
| Ruedita terminada | `verify/ruedita-done-*.png` | Anillo verde y aviso de avance. |
| Ruedita cortada | `verify/ruedita-cut-*.png` | Anillo rojo, «Se cortó» y el motivo. En celular el cartel de dos líneas entra. |
| Vecino en 8 poses | `verify/vecino-poses-desktop.png` | Codos, rodillas, dedos y botines como en la maqueta; prendas de mano y adornos de cada personaje en su lugar. |

Diferencia menor: la ruedita del juego muestra la inicial del material en su color (como la tarjeta «En la mano») en lugar del emoji de la maqueta.
