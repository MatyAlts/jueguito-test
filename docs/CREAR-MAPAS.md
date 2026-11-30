# Crear un barrio

Abrí **Modo Municipio** desde la pantalla de entrada. Partí de La Rotonda o Pasaje del Ombú y elegí una pieza en el plano. Probá colocar un farol junto al corralón. Movelo, giralo un cuarto de vuelta y duplicalo. Deshacer y rehacer permiten comparar los cambios antes de probar la partida.

## Qué necesita la cuadra

Cada una de las cuatro parejas necesita una parcela, un depósito y un punto de entrada propios. El mapa tiene un Súper Tito. Conservá el acceso peatonal entre las entradas, el comercio y las parcelas. La validación revisa caminos y la distancia de cada parcela a sus materiales.

El archivo termina en `.barrio.json`. La versión 2 contiene `schemaVersion`, `name`, `pieces` y `triggers`. Cada pieza tiene un identificador único, tipo de catálogo, coordenadas horizontales `x` y `z`, giro entero de 0 a 3 y escala de 0,5 a 2. Para parcela, depósito y entrada, `team` va de 0 a 3. La escala 1 equivale al tamaño del catálogo. Caben 128 piezas y 32 disparadores en hasta 49.152 bytes. El importador migra la versión histórica con cuatro pares de coordenadas en `plots`, un `shop` y un `supply`.

## Armar un secreto

Colocá una pieza de tipo secreto y vinculala al disparador por su identificador. Elegí si se activa al acercarse (`approach`) o investigar con clic (`inspect`). Se puede pedir que sea de noche (`night`), que haya dos vecinos juntos (`together`) o dejarlo disponible en todo momento (`always`). Las acciones disponibles son publicar un anuncio o entregar la recompensa de la sala. Escribí el mensaje que verá quien lo descubra. Probá el recorrido desde el punto de entrada.

## Compartir y volver a jugar

Exportá el archivo para conservar una copia o importalo en otra computadora. La galería del servidor guarda el barrio y genera una miniatura y un código. Desde otra sesión del mismo servidor, buscá el nombre o código, abrí la ficha y probalo. La ficha admite valoración y reporte. Los archivos del servidor viven en `data/gallery`, o en el directorio indicado por `VECINOS_GALLERY_DIR`.

## Una futura edición de escritorio

El contrato `WorkshopProvider` separa la búsqueda, la carga y la publicación de la interfaz. Un adaptador de escritorio podría implementar esas operaciones con los archivos y metadatos de Steam UGC. El ejecutable de escritorio tendría que gestionar la sesión de Steam, presentar sus acuerdos y volver a validar el mapa descargado con el esquema compartido. La edición de navegador usa los proveedores local y de la galería del barrio.
