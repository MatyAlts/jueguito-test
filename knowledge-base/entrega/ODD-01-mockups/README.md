# Maquetas ODD-01

Design system revision: 1
Decision: yes (2026-11-30)
Approval: approved (2026-11-30, by user)
Preview: rendered (2026-11-30, `previews/`)

## Pantallas

| Archivo | Estados |
|---|---|
| `menu.html` | pausa, confirmar salida, configuración (sonido, mouse, pantalla, teclas) |
| `hud.html` | mano vacía, material, revoleando, sin pagar, pago, carga pesada |
| `tienda.html` | cartel de defensa, sabotaje, herramienta, apuesta y catálogo de textos |
| `materiales.html` | en el corralón, fuera de la vista, entregando |
| `animaciones.html` | seis animaciones de objetos |

Abrir cualquier `.html` en el navegador y cambiar de estado con la barra superior.
Las figuras de la escena son esquemáticas: en el juego se usan los modelos 3D.

## Movimiento (sin pantalla propia)

| Aspecto | Hoy | Propuesto |
|---|---|---|
| Altura de salto | ≈ 1,0 m (`jump` 6) | ≈ 1,4 m (`jump` ≈ 7,1) |
| Saltar al salir de un borde | no | margen de ≈ 0,12 s |
| Correr (Shift) | sí, 8 | se quita para los jugadores |
| Caminar | 5 | igual |
| Doble salto | no | no |

Interpretación a confirmar: «que no se pueda correr» = se elimina correr con
Shift y queda solo la velocidad de caminar.

## Reglas

- En la tienda cada góndola muestra siempre nombre y precio (el de tu pareja,
  con descuento si corresponde). La ficha con la descripción aparece al apuntar.
- «Salir del barrio» pide confirmación.
- Con «Reducir sacudidas, destellos y animaciones» se apagan las animaciones
  decorativas.
- Carretilla y Zapatillas no tienen efecto en el código actual (decisión abierta).
