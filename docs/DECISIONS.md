# Decisiones

- Usamos un entorno Node/npm temporal fuera del repositorio porque la consola carece de ambos comandos en PATH. Se revierte usando cualquier instalación compatible.
- Conservamos el prototipo en legacy para comparar regresiones. El binario sale del índice en el siguiente commit. La limpieza histórica queda pendiente porque requiere reescribir Git.
- La timba usará moneda ficticia y deberá poder desactivarse. Simular apuestas puede elevar la clasificación por edad en tiendas. Descartamos integrarla a la condición de victoria para que se pueda retirar sin cambiar la obra.

- El cliente predice con el mismo mundo Rapier y el servidor confirma secuencias. Descartamos aceptar posiciones del navegador porque permitía saltos arbitrarios. Para reemplazar la predicción, conservar la entrada por intenciones y las cinco mediciones consecutivas de convergencia de G5.
- La sala negocia compresión WebSocket. La primera medición de tráfico sin compresión superó 96 KB/s. La negociación se controla en apps/server/src/index.ts y G5 mide el tráfico que realmente pasa por TCP.
- La prueba de ciclo usa un multiplicador de reloj exclusivo de NODE_ENV=test. Construcción, elecciones, votos y tasación siguen el mismo código de una sala normal. Las simulaciones de balance usan tiempo fijo de 1/30 s sin aceleración de reglas.
- La votación de revancha concede dos segundos para que el resto se sume al llegar a la mayoría. Si votan todos comienza inmediatamente. Se puede cambiar el plazo manteniendo el reinicio atómico de la sala.
- Las simulaciones G6 recorren compra, traslado, colocación, construcción y física a 30 Hz con el mismo paso de servidor. La semilla controla elecciones de los bots. Se descartó asignar ganadores por sorteo para cumplir el rango. El desempate aleatorio interviene únicamente entre casas de igual tasación.
- La timba se desactiva con VECINOS_TIMBA=off. El servidor decide resultados y pagos. En apuestas sobre la primera casa, el pago depende de la obra efectivamente completada.

- Para ocho jugadores, cada navegador establece enlaces WebRTC de audio con los demás participantes que activaron la voz. Cada emisor conecta su pista según alcance, obstáculos y objetos de voz. El servidor de salas transporta señalización. Una migración a SFU debe conservar el contrato VoiceTransport y volver a medir atenuación y reconexión con G8.
- El modelo facial y WebAssembly se sirven desde el mismo origen y se cargan recién después del consentimiento. Descartamos la inferencia remota para mantener los fotogramas en el equipo. Se puede reemplazar el detector conservando la interfaz de expresiones cuantizadas y la prueba de apagado de la cámara.

- Cada sala conserva su diseño municipal y usa la misma transformación de piezas en reglas, físicas y escena. El servidor devuelve el mapa validado al entrar. Mandarlo en cada snapshot multiplicaría el tráfico con los mismos datos. Para cambiar la representación, conservar la prueba G9 de aparición, aviso y colisión en un mapa editado.
- La galería guarda un archivo por código y deriva su miniatura de las piezas validadas. El alta hace visible el archivo completo de una vez y las actualizaciones se serializan por código. Se puede reemplazar el almacenamiento detrás del proveedor conservando los endpoints.
