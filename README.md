# Vecinos en Obra

## Levantar el barrio

Con Node 22.14 o posterior y npm, ejecutá desde la raíz:

```sh
npm install
npm run dev
```

Abrí http://localhost:5173. El servidor de salas escucha en el puerto 2567. Para probar desde otra computadora en la misma red, usá la dirección local del anfitrión en lugar de localhost y permití ambos puertos en la red privada.

## Verificar

Ejecutá `npm run verify` desde la raíz. Cada gate requiere evidencia ejecutable y el proceso devuelve un código distinto de cero si falla alguno. El avance de la construcción figura en docs/PROGRESS.md.

## Voz y cámara en red local

Para movimiento y construcción, las otras computadoras pueden usar HTTP en la red privada. Para usar micrófono o cámara en esas computadoras, abrí el juego por HTTPS con un certificado válido para el nombre del anfitrión. En localhost también funcionan los permisos de medios. La cámara y el micrófono se activan por separado dentro del juego.

Si ya tenés un certificado y clave PEM de tu red, en la terminal del anfitrión:

```powershell
$env:VECINOS_TLS_CERT = "C:\certificados\barrio-cert.pem"
$env:VECINOS_TLS_KEY = "C:\certificados\barrio-key.pem"
npm run dev
```

Entrá a la URL HTTPS que imprime Vite y compartí el enlace de sala. Vite reenvía la señalización y el juego por el mismo origen en /salas. La voz viaja por WebRTC. Para redes con NAT, configurá STUN_URLS, TURN_URLS, TURN_USERNAME y TURN_CREDENTIAL en el entorno del servidor. Las listas de URLs van separadas por comas. El relay TURN debe aceptar los dispositivos de la partida. Guardá las credenciales fuera del repositorio.

## Probar con amigos

Una persona levanta el juego y entra al barrio. Con Esc puede copiar la invitación, que contiene el código de sala. Para jugar en LAN hay que abrir primero la URL del anfitrión con su dirección de red. Si el enlace contiene localhost, cambialo por esa dirección antes de compartirlo. El anfitrión elige partida estándar o corta. Cada participante selecciona pareja antes de arrancar. Los lugares libres los ocupan bots.

Mantené Q para hacer caras. Con Q apretada, hacé clic para pasar a los avisos, elegí una dirección con el mouse y soltá Q. Podés señalar un material o pedir ayuda aunque el micrófono esté apagado. En Esc → Vecinos de la sala se puede votar una expulsión. Hacen falta votos de más de la mitad de los humanos conectados. La timba se puede cerrar con VECINOS_TIMBA=off.

Para editar mapas usá Modo Municipio y consultá [Crear un barrio](docs/CREAR-MAPAS.md). Para medir red, abrí con ?debug=red y entrá al panel de pausa. El panel muestra tick, ida y vuelta y tamaño de estado antes de compresión. Permite simular retardo local. Adelantar fase además requiere que el anfitrión haya iniciado el servidor con VECINOS_DEBUG=1.

Las pruebas de navegador usan Chromium de Playwright o una instalación local de Chrome o Edge. En un equipo sin ninguno, descargá Chromium para la cuenta del usuario con `npx playwright install chromium`. También se puede indicar un ejecutable compatible con PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH.

## EasyPanel

Usá el Dockerfile del repositorio. En **Domains**, apuntá la ruta `/` del dominio al puerto interno **5173** con protocolo interno **HTTP** y HTTPS público. El mismo puerto sirve el menú, la galería, `/health` y los WebSockets de las salas. Esta configuración usa una sola ruta y no requiere StripPrefix. Si definiste la variable `PORT`, usá `5173` o quitá la variable para tomar el valor predeterminado.
