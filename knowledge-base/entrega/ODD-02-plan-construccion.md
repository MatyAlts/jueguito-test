# Plan · Que construir se entienda y funcione

Estado: aprobado el 2026-12-08. Fases 1 y 2 implementadas (maqueta salteada a pedido del usuario),
verificadas con typecheck, lint, build, tests/rules 92/92 y recorrido en navegador; sin commit.
Fases 3 y 4 (2026-12-08): guía aprendida recién al colocar (se cierra a los 90 s por §15); `full-match.test.ts`;
tests/rules 93/93 y m7 experience, menu y pause-menu aprobados. Primera casa terminada a los 117–142 s (antes 80–104 s).
Faltan la prueba manual del usuario y la fase 5.

Idea central (`docs/PROMPT-MAESTRO.md` §2): «Construí tu casa. Arruiná la del resto. Negá todo.»
Pilares que mandan acá: se aprende en un minuto sin manual; cooperar es mejor que ir solo.

```mermaid
flowchart LR
  A[Corralón] --> B[Cargar] --> C[Colocar en la obra] --> D[Plata]
  D --> E[Súper Tito] --> F[Decorar, defender o sabotear] --> G[Reparar] --> H[Tasación]
  C --> A
```

## Diagnóstico
- En partida la entrega funciona: un jugador conectado al servidor hizo avanzar la obra.
- La zona de entrega es invisible (2,5 m de tres puntos al frente de la parcela).
- Un clic fuera de la zona suelta el paquete.
- ODD-02 puso paquetes en la sala previa, donde no se puede construir.
- El estilo de la casa depende de dónde te parás al entregar y no se explica.
- Los carteles de estilo tapan la vista al llegar a la obra.
- Sin confirmar cuál de estas trabó al usuario.

## Fases
1. **Destrabar:** zona de entrega dibujada en el piso, que se enciende con el material correcto;
   la mano dice «colocar» solo adentro; en la sala previa, agarrar un paquete avisa que empiece la partida.
2. **Ver el avance:** aviso por entrega («Cimientos 1/3»), carteles de estilo más chicos y explicados.
3. **Aprender solo:** la guía «Tu primera pared» termina recién cuando colocás tu primer paquete.
4. **Ciclo completo:** prueba automática hasta la tasación (obra, plata, súper, sabotaje, reparación)
   y prueba manual de una partida corta.
5. **Cierre:** suite completa de a un archivo, commit y PR.

Aceptación: alguien nuevo coloca su primer paquete en menos de un minuto sin ayuda.
