# ODD-03 · Mapa más amplio, más velocidad, colisiones y modelos

- Modo: ODD, confirmado por el usuario el 2026-12-08.
- Maqueta: `Decision: no` (salteada a pedido del usuario solo para este cambio).
- Estado: implementado en la rama `odd-03-mapa-velocidad-modelos` (sobre `1077d49`), commiteado y subido; falta la prueba del usuario.

## Alcance
Arreglar bugs (a buscar, sobre todo trabarse o atravesar cosas), separar más los objetos,
caminar más rápido y modelos más prolijos (objetos sueltos, materiales, corralón, entorno y casas).
Los productos del súper quedaron fuera por elección del usuario.

## Cambios
- Borde de ±43 a ±52 (`content/bounds.ts`); parcelas (±24, ±23); corralones (±15,5, ±8,5).
- Caminar 5 → 6,3 y correr 8 → 10.
- Colisiones nuevas: kioscos, obra suspendida, bancos, faroles, postes, tanque, macetas, buzón,
  tendedero, frentes de casilla y chalet, postes del corralón (`content/street.ts`).
- Soltar un objeto contra una pared ya no lo deja del otro lado.
- Los pisos de parcela ya no hunden los pies (estaban 27 cm sobre el piso físico).
- Medianera visible; cartel del corralón con el nombre de la pareja.
- Modelos nuevos: `kit.ts`, `furniture.ts`, `parcels.ts`, `outdoors.ts`, `house-details.ts`.

## Verificación (2026-12-08)
- typecheck, lint y build: aprobados.
- Suite completa de a un archivo: 191/194. Después se recalibraron `roof-browser` y G8 para la velocidad nueva (pasan).
- `tests/m4/camera.test.ts` (también dentro de G8): intermitente, ya fallaba antes del cambio.
- `tests/m1/avatar.test.ts`: no corre, falta el navegador `chromium_headless_shell` de Playwright.
- Modelos revisados en capturas; no se jugó una partida a mano.

## Pendiente
- Medir cuánto tarda la primera casa con las distancias y velocidad nuevas.
- Prueba manual del usuario (también la de ODD-02, nunca confirmada).
- Estanterías del súper: siguen sin colisión.
- El mapa «Pasaje del Ombú» conserva su disposición compacta.
