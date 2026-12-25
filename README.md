# Translator (v2.1 - Draggable)

Script de usuario que traduce subtítulos/captions dinámicos (EN → ES) en un recuadro flotante arrastrable con posición persistente.

## Requisitos

Este script requiere un gestor de *userscripts* instalado en tu navegador. Se recomienda y utiliza con:

- **Tampermonkey:** https://www.tampermonkey.net/

## Instalación con Tampermonkey

1. Instala la extensión **Tampermonkey** en tu navegador desde https://www.tampermonkey.net/ (disponible para Chrome, Edge, Firefox, Safari y Opera).
2. Haz clic en el ícono de Tampermonkey en la barra del navegador y selecciona **Crear un nuevo script...** (*Create a new script*).
3. Borra el contenido de ejemplo y pega todo el código del archivo [`code.jsx`](code.jsx).
4. Guarda el script con **Ctrl + S** (o **Archivo → Guardar**).
5. Asegúrate de que el script esté **activado** en el panel de Tampermonkey y recarga la página donde desees usarlo.

> **Nota:** La primera vez que el script traduzca texto, Tampermonkey puede pedirte permiso para conectarse a `translate.googleapis.com` o `api.mymemory.translated.net`. Selecciona **Permitir siempre el dominio** para que funcione sin interrupciones.

## Uso

- **Mover el recuadro:** Haz clic y arrastra el traductor a cualquier parte de la pantalla (la posición se guarda automáticamente).
- **Restablecer posición:** Haz doble clic sobre el recuadro.
- **Ocultar:** Haz clic en el botón `×`.

## Licencia

Copyright © 2026 [LuisFerSuarez.com](https://LuisFerSuarez.com/). Todos los derechos reservados.  
Se permite su uso personal tal cual, sin modificación ni redistribución. Consulta el archivo [LICENSE](LICENSE) para más detalles.
