# Web de MiMain

Web pública de MiMain en español, inglés y portugués: qué hace la app, dónde descargarla, **política de privacidad** y **términos de uso**. Riot la exige para dar la clave de producción, y Google Play pide el enlace a la privacidad.

Es HTML estático generado por `build.mjs`, sin dependencias, sin cookies, sin analítica y sin nada cargado de otros sitios. Se publica gratis en Cloudflare Pages.

## Estructura

| Archivo | Qué es |
|---|---|
| `content/es.mjs` | Todos los textos en español (la base). `en.mjs` y `pt.mjs` tienen la misma forma |
| `build.mjs` | Genera `dist/`: portada, privacidad y términos por idioma, 404, `_headers`, `robots.txt` y `sitemap.xml` |
| `assets/` | Estilos, la fuente Cinzel (licencia OFL), el arte de Clona y las capturas de la app |
| `tools/export-clona.mjs` | Exporta el dibujo de Clona desde `mobile/src/components/pet/parts.tsx`, así la web usa el mismo arte que la app |
| `tools/capture-screens.ps1` | Toma las capturas desde un celular con la app de `develop` en modo demo |
| `site.example.json` | Modelo de los datos de quien publica. La copia con los datos reales, `site.local.json`, no se sube a GitHub |

## Comandos

```powershell
cd web
node build.mjs --draft          # borrador: marca en amarillo lo que falta y pide no indexar
node build.mjs                  # versión para publicar: exige site.local.json completo
node tools/export-clona.mjs     # si cambió el dibujo de Clona (necesita npm install en mobile/)
pwsh tools/capture-screens.ps1  # si cambiaron las pantallas de la app
```

Para verla en local, desde la raíz del repositorio:

```powershell
node proxy/node_modules/wrangler/bin/wrangler.js pages dev web/dist --port 8788
```

## Publicar

La web está en **https://mimain.stratumlabs.pe**. Cloudflare unió Pages a Workers, así que se publica como un Worker con archivos estáticos (`wrangler.jsonc`, Worker `mimain`), en el plan gratuito. Las visitas a archivos estáticos no se cobran.

1. **Datos de quien publica.** `site.local.json` (copia de `site.example.json`) tiene:
   - `domain`: la dirección de la web.
   - `operator`: quién responde por MiMain.
   - `contactEmail`: el correo público de contacto.
   - `playStoreUrl`: vacío hasta que la app esté en Google Play; al llenarlo, el botón «Pronto en Google Play» pasa a ser «Descargar».
2. **Generar y subir**, desde `web/`:

   ```powershell
   node build.mjs
   node ../proxy/node_modules/wrangler/bin/wrangler.js deploy
   ```

   Así se suben solo los archivos que cambiaron. El dominio y la desactivación de la dirección `*.workers.dev` están en `wrangler.jsonc`.
3. **Verificación de Riot:** al enviar la solicitud de clave de producción, Riot te da un texto. Guárdalo solo en `web/riot.txt` (sin espacios ni saltos de línea extra), vuelve a generar y subir la web, y comprueba que se ve en `https://mimain.stratumlabs.pe/riot.txt`. Cuando Riot verifique el dominio, borra `riot.txt` y vuelve a subir la web.

Las páginas llevan `Cache-Control: no-transform`. Sin esa cabecera, Cloudflare insertaría su script de Web Analytics, que está activado para todo `stratumlabs.pe`, y la web dejaría de cumplir lo que dice su política de privacidad.

Los textos legales son una base escrita en lenguaje simple a partir de lo que la app hace de verdad. Antes de publicar, conviene que los revise un abogado. Si la app empieza a usar otros datos (por ejemplo, con el inicio de sesión de Riot), hay que actualizar la política y la fecha `updated`.
