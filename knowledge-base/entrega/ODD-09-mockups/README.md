# Maquetas ODD-09 · Correr con aguante y pantalla completa

Design system revision: 1
Decision: yes (2026-12-10)
Approval: approved (2026-12-10, by user)
Preview: rendered (2026-12-10, `previews/`, 390×844 y 1440×900)

Se abre directo (`correr.html`); los estados están en la barra de arriba.

| Estado | Qué muestra |
|---|---|
| `#lleno` | Caminando con el aguante lleno: la barrita no se ve. |
| `#corriendo` | Barrita ámbar arriba de la tarjeta de la mano, bajando; la rayita marca el 30 %. |
| `#sin-aire` | Vacía: roja, late y el aviso dice que hay que esperar. |
| `#cargando` | Con material en la mano: se camina y el aviso lo dice. |
| `#pausa` | Botón nuevo «Pantalla completa · Ctrl también corre» en el menú de pausa. |
| `#teclas` | Fila «Correr: Shift · Ctrl en pantalla completa» en Teclas. |

## Reglas

- Shift mientras avanzás: de 6,3 a 10 m/s, con 5 s de aguante que se recupera a 0,7 por segundo tras un respiro de 0,8 s.
- Vacío, se vuelve a correr al 30 %. Hacia atrás no se corre.
- Con material o algo pesado en la mano se camina. Los bots corren con las mismas reglas.
- Ctrl corre solo en pantalla completa con el teclado tomado por el juego (Keyboard Lock de Chrome): afuera, Ctrl+W cierra la pestaña.
