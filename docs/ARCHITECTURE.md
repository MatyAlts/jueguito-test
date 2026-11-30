# Arquitectura

```mermaid
flowchart LR
  Navegador[Cliente Three.js] -->|Intenciones| Sala[Servidor Colyseus]
  Sala -->|Estado autorizado| Navegador
  Contratos[packages/shared] --> Sala
  Contratos --> Navegador
```

El contrato separa las entradas del jugador de la posición y velocidad que publica la sala. La validación comprueba estructura y rangos antes de aceptar una intención.
