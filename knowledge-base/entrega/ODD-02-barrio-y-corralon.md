# ODD-02 · Barrio más grande y corralón visible

- Modo: ODD, confirmado por el usuario el 2026-12-08.
- Maqueta: `Decision: no` (salteada a pedido del usuario solo para este cambio).
- Estado: implementado en la rama `ajustar-alturas-plaza-y-corralon`, sin commit; falta la prueba del usuario.

## Alcance
Que se vean el corralón y los paquetes de material; agrandar un poco el mapa.

## Cambios
- Parcelas de (±15, ±14) a (±19, ±18); centro único en `content/plots.ts`.
- Corralones a (±12, ±6,5). Borde exterior del mapa sin cambios.
- Se corrieron árboles, bancos, farol, objetos sueltos, la quinta parcela y sus pistas.
- Corralón con piso del color de la pareja y cartel alto; paquetes sueltos 1,7× (solo imagen).
- Cuatro paquetes por corralón (antes dos), presentes desde la sala previa.

## Verificación
- typecheck, lint, build y `tests/rules` (88/88): aprobados.
- Visto en navegador: corralón de Los Ladrillos con su paquete.
- No ejecutadas: pruebas de navegador, gates y m*.
