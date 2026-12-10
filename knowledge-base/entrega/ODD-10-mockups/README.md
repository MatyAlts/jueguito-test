# Maquetas ODD-10 · Armar la partida y vecinos más humanos

Design system revision: 1
Decision: yes (2026-12-10)
Approval: approved (2026-12-10, by user) · vecinos: versión suave
Preview: rendered (2026-12-10, `previews/`, 390×844 y 1440×900)
Visual verify: passed (2026-12-10, `verify/`)

Para verlas: `python -m http.server 8093 --directory jueguito-test` y abrir
`http://localhost:8093/knowledge-base/entrega/ODD-10-mockups/`.

## Pantallas

| Archivo | Estado | Qué muestra |
|---|---|---|
| `partida.html` | `#anfitrion` | El cartel de la sala previa con las opciones: duración 7/10/15 min, bots por pareja (ninguno, 1, 2), cómo juegan (tranquilos, normales, picantes), cielo (día y noche, siempre de día, siempre de noche) y cuándo anochece (normal o temprano). |
| | `#invitado` | Los demás ven lo que eligió el anfitrión mientras esperan. |
| | `#noche` | Con «Siempre de noche», el barrio a oscuras y la opción de anochecer apagada. |
| `vecinos.html` | `?pose=` | El vecino de hoy, la versión **suave** y la **realista**, animados lado a lado. |

`rig10.js` arma las dos versiones con las mismas articulaciones que el juego.

## Reglas propuestas

- Sabotajes y eventos del barrio siguen en todas las partidas (pedido del usuario).
- El reloj de la partida no cambia con el cielo: la Timba y la campana abren cuando el reloj llega a la noche. «Siempre de día» y «Siempre de noche» cambian solo la luz.
- Anochecer temprano: la tarde llega al 25 % y la noche a la mitad de la partida (hoy, al 31 % y al 69 %).
- Luz: al implementar se vio que el cambio entre mañana, tarde y noche ya tardaba ~1,5 s (no «se fundía despacio», como decía esta maqueta). Se dejó igual: lo que hacía largo el día era la tarde, y eso lo acorta «anochece temprano».
- Bots: completan los lugares libres hasta 0, 1 o 2 por pareja. Una pareja sin nadie no juega.
  - **Tranquilos**: no corren, sabotean poco y se distraen más.
  - **Normales**: como hasta ahora.
  - **Picantes**: corren seguido, le apuntan al que va primero y se defienden.
- Vecinos: el usuario elige suave o realista y se aplica a los 8 personajes (cada uno con su pelo y sus adornos).
