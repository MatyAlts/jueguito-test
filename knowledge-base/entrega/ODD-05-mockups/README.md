# Maquetas ODD-05 · Súper de Don Tito ordenado

Design system revision: 1
Decision: yes (2026-12-09)
Approval: approved (2026-12-09, by user)
Preview: rendered (2026-12-09, `previews/`, 390×844 y 1440×900)

## Pantallas

| Archivo | Estados (barra de arriba) |
|---|---|
| `tienda.html` | `#plano` propuesta en planta · `#entrada` vista desde la puerta · `#cartel` cartel de afuera · `#hoy` plano actual |

Abrir `tienda.html` en el navegador y cambiar de estado con la barra superior.
Las figuras son esquemáticas: en el juego se usan los modelos 3D. Las coordenadas del plano
(en metros, relativas al centro del súper) son las que se usarían en `content/shop.ts`.

## Pedido

«La tienda mejor diseñada y organizada»: cuesta encontrar las cosas y es incómodo moverse.

## Propuesta

- Góndolas contra las paredes y una sola isla baja (1,1 m) en el medio, en vez de tres filas de diez.
- Seis secciones con color propio, franja en el piso y cartel colgado a 2,7 m:
  Cuidá tu casa (7 defensas, pared izquierda), Servicios y obra (5 sabotajes, isla atrás),
  Mugre y desorden (5 sabotajes, isla adelante), Bromas pesadas (8 sabotajes, fondo),
  Herramientas (3, pared derecha adelante) y La Timba (3 mesas, rincón del fondo a la derecha).
- Adentro de cada sección, del más barato al más caro.
- Pasillos de 1,7–2,5 m (hoy 1,47 m); se saca el poste de la puerta; la caja pasa a la izquierda de la entrada.
- Cartel «¿Qué buscás?» afuera, al lado de la puerta, con flecha, ubicación y rango de precios de cada sección.
- Mismo tamaño de local (11 × 7,5 m adentro).

`(TBD)` Nombres de las tres secciones de sabotaje: propuestos, a confirmar.

## Implementación y verificación visual (2026-12-09)

Visual verify: passed (2026-12-09, `verify/`, 1440×900 y 390×844)

- Capturas del juego con Chromium sin ventana sobre la GPU real: afuera (pizarrón), en la puerta,
  pared izquierda, pared derecha y mirando a la salida.
- Coinciden con la maqueta: secciones, colores, carteles colgados, isla baja, caja a la izquierda
  de la puerta, Timba en su rincón y sin poste en la entrada.
- Diferencia corregida al verificar (menor): en la pared izquierda y en el lado de atrás de la isla
  los precios se leían de caro a barato. Ahora se leen de barato a caro de izquierda a derecha,
  parado frente a cada góndola, y hay una prueba que lo controla.
- En 390×844 el HUD del juego ocupa casi toda la pantalla. El juego apunta a escritorio y eso no
  cambia en esta entrega.
- Las góndolas siguen sin sólido, como antes: se puede pasar a través de la isla.
