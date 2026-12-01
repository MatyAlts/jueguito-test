# Sistema de diseño · Vecinos en Obra

Mode: system-and-mockups
Revision: 1
Approval: approved (2026-11-30, by user)

Política elegida por el usuario el 2026-11-30: definir el sistema ahora y
revisar una maqueta de cada cambio visual antes de programarlo.

## Origen

Auditoría de la interfaz existente en el commit `4558dad`. No hay rebranding:
se conservan la paleta, la tipografía y la forma de cartel que ya usa el juego.

- `apps/client/src/style.css`: HUD, pantalla de entrada y menú de pausa.
- `apps/client/src/feel/style.css`: diálogo de opciones y tutorial.
- `apps/client/src/store.ts`, `plots.ts`, `site-choices.ts`: carteles en el mundo 3D.
- `apps/client/index.html`: estructura y textos.

## Archivos

| Archivo | Para qué |
|---|---|
| `tokens.css` | Colores, tipografía, espaciado, radios, sombras, foco y movimiento |
| `components.html` | Referencia visual de componentes y estados |
| `brand.md` | Nombre, tono, logo e imágenes |
| `brand.js` | Nombre mostrado en las vistas previas |
| `assets/logo.svg` | Logotipo provisorio |
| `previews/` | Capturas a 390×844 y 1440×900 |

## Reglas de uso

1. **Cartel de obra.** Todo panel flotante es crema o verde, con borde y sombra
   dura desplazada. Sin vidrio, sin degradados.
2. **Crema para leer y decidir** (menús, fichas, carteles de precio). **Verde
   para el HUD** que convive con el juego.
3. **El ámbar marca la acción o la selección** en HUD verde. El ladrillo marca
   peligro, salida y foco.
4. **El color nunca va solo.** Materiales, equipos y estados llevan además
   texto o símbolo.
5. Cifras (precios, porcentajes, cantidades) con `tabular-nums`.
6. Movimiento corto, de salida rápida. Respeta `prefers-reduced-motion` y la
   opción «Reducir sacudidas y destellos».
7. El juego es de escritorio. La vista de 390 px sirve para revisar que los
   componentes se acomoden, no es una plataforma de juego.

## Pendiente (TBD)

- Logotipo definitivo: hoy es el título en texto.
- Íconos de objetos: se usa el modelo 3D de cada producto o su inicial; no hay
  ilustraciones propias.

## Cómo reemplazar

- Nombre: cambiar `name` en `brand.js`.
- Logo: sobrescribir `assets/logo.svg` conservando la ruta.
- Colores y medidas: editar `tokens.css`, subir `Revision:`, volver a poner
  `Approval: pending` y rehacer las capturas.
