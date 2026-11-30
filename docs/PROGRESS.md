# Progreso

## M0 en curso

El repositorio contiene el prototipo original. Todavía no hay mediciones G1–G11. Node y npm no aparecen en PATH.

## Plan de entrega

1. M0. Preservar el prototipo en legacy, preparar workspaces, verificación reproducible y documentación.
2. M1. Probar movimiento, caras e impactos en dos navegadores.
3. M2. Completar una partida con bots y revancha.
4. M3. Verificar sabotajes, reparaciones y distribución de victorias en 200 partidas.
5. M4. Medir audio remoto y sincronización facial.
6. M5. Comprobar acceso al contenido del barrio.
7. M6. Crear, publicar y jugar un barrio desde el editor.
8. M7. Medir render y memoria, verificar accesibilidad, producir el diario y cerrar la auditoría.

Cada hito requiere juego en navegador, capturas revisadas en ambos tamaños, revisión independiente, correcciones y commit. El cierre requiere un clon limpio.

## Próximo paso

Preparar Node y npm locales y verificar versiones antes de instalar dependencias.

## Evidencia M0

En un clon local limpio, npm install agregó 282 paquetes. npm run dev levantó Vite (HTTP 200 en 5174 porque 5173 estaba ocupado) y Colyseus (/health devolvió status ok, protocolo 1). npm run verify ejecutó los once gates. G1 pasó con 22 pruebas y G2 con 136326 bytes gzip. G3–G11 fallaron por suites aún ausentes, código global 1.

Entrada, movimiento y regreso con Esc probados en navegador. Las capturas docs/capturas/M0-1366x768.png y M0-1920x1080.png se abrieron tras corregir el título. La revisión encontró un problema en el arranque de producción y otro en el criterio de capturas. Se agregó el punto de entrada y la comprobación de botón habilitado. Pendiente confirmación independiente de correcciones.

M0 cerrado. Revisión independiente de seguimiento: major y minor cerrados; el entrypoint de producción sirvió el juego y la salud de salas en puertos independientes. La imagen Docker no se ejecutó.

## M1 en curso

Conectar dos clientes, compartir movimiento, cara y objetos con autoridad de sala; medir impactos, recuperación y juego en navegador.
