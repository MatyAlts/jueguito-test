# Arquitectura

```mermaid
flowchart LR
  Navegador[Cliente Three.js] -->|Intenciones| Sala[Servidor Colyseus]
  Sala -->|Estado autorizado| Navegador
  Contratos[packages/shared] --> Sala
  Contratos --> Navegador
```

El contrato separa las entradas del jugador de la posición y velocidad que publica la sala. La validación comprueba estructura y rangos antes de aceptar una intención.

## Voz

La señalización valida mensajes de audio entre participantes de la misma sala que activaron voz. Los demás clientes siguen jugando. El servidor distribuye la configuración ICE al entrar en voz. El navegador mantiene una conexión WebRTC con cada vecino que se suma. La cámara opcional ejecuta Face Landmarker localmente y comparte valores faciales cuantizados.

Para migrar a un SFU, reemplazar la implementación de VoiceTransport por un cliente SFU. El servidor de salas debe emitir tokens efímeros por identidad y sala, con permiso para publicar una pista de audio propia y suscribirse a la sala. Asociar cada pista entrante al identificador de actor, conservar el grafo espacial y hacer limpieza al desconectar. Probar G8 contra el nuevo transporte antes de ampliar el cupo.

## Ciclo de una partida

La sala recibe intenciones e integra Rapier a 30 Hz. La simulación sincroniza obra y recursos, actualiza comercio y bots, avanza los vecinos y el mazo de eventos y evalúa la tasación. Los snapshots se emiten a 20 Hz. El cliente predice su personaje con Rapier y suaviza los remotos mediante un búfer. G6 ejecuta el mismo paso de simulación con cuatro parejas de bots.

## Modo Municipio

El editor, el proveedor de archivos, la galería y la creación de salas pasan por validateMap. NeighborhoodLayout traduce las coordenadas de cada parcela o comercio al mundo y determina posiciones de obra, entrada y entrega. El servidor evalúa cada disparador declarado y calcula la recompensa. La galería local conserva archivos por código y genera la miniatura a partir de las piezas. La guía de edición está en CREAR-MAPAS.md.
