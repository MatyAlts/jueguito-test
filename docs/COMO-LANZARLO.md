# Cómo lanzar la construcción

Necesitás git, Node.js 22 o superior y Claude Code.

## 1. Bajar el proyecto

El prompt ya está en la rama `prompt-maestro`. Corré esto donde quieras tener el proyecto:

```powershell
git clone -b prompt-maestro https://github.com/MatyAlts/jueguito-test vecinos-en-obra
```

Si ya tenías el repo clonado, entrá a su carpeta y corré:

```powershell
git fetch origin
```

```powershell
git switch prompt-maestro
```

La construcción ocurre en esa rama, así que `main` queda como está.

## 2. Abrir Claude Code en esa carpeta

- Usá el modelo más capaz que tengas disponible.
- Poné el modo de permisos en **auto**. `/goal` mantiene el trabajo en marcha, pero no aprueba herramientas por sí solo.

## 3. Pegar este mensaje

Al pegarlo autorizás lo que dice la sección 0.2 de [PROMPT-MAESTRO.md](PROMPT-MAESTRO.md): trabajar en modo ODD sin control previo de diseño visual, usar subagentes, y descargar paquetes de npm, el modelo de seguimiento facial y assets CC0 de las fuentes listadas. Hace commits locales; no hace push ni despliega.

Un solo mensaje: fija el objetivo y arranca.

```text
/goal Construí el juego descripto en docs/PROMPT-MAESTRO.md. Leelo entero antes de empezar y releelo junto con docs/PROGRESS.md después de cada compactación. El objetivo se cumple solo cuando en esta conversación se vea todo esto: (1) la salida completa de `npm run verify`, corrido desde limpio después del último cambio de código, con los gates G1 a G11 en PASS y código de salida 0; (2) la tabla de criterios de aceptación de los hitos M0 a M7 con evidencia por fila y ninguna fila pendiente; (3) el resultado de una revisión hostil hecha por un subagente con contexto nuevo, sin hallazgos blocker ni major abiertos; (4) la confirmación de que un clon limpio levanta con los comandos del README; (5) el resumen de docs/INFORME-FINAL.md, incluida la lista de lo que solo puede validar una persona. No vale poner PASS salteando, desactivando o aflojando tests o umbrales. Lo marcado MANUAL en el prompt maestro (FPS sin GPU, audición y diversión) no bloquea. No hagas push ni despliegues. O bien detenete tras 250 turnos y reportá estado, bloqueos y próximo paso.
```

## Mientras corre

- `/goal` sin argumentos muestra turnos, tokens gastados y por qué todavía no se cumplió.
- `/goal clear` lo detiene.
- Si te quedás sin límite de uso, el objetivo queda en pausa: retomá la misma sesión.

## Controlar el costo

El tope de 250 turnos es un punto de partida: subilo o bajalo. Para gastar de a poco, reemplazá las condiciones (1) y (2) para que terminen en **M1** (personaje, cara, físicas y red con dos clientes). Jugalo con alguien y recién ahí lanzá el resto.
