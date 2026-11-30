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
