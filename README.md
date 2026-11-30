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
