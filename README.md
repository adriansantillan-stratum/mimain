# MiMain

App móvil para jugadores de League of Legends. Muestra tu campeón principal, tu historial reciente y un **nivel de estrés** que sugiere pausas sin decidir por ti. Incluye a **Clona**, una mascota original que crece cuando terminas partidas sin AFK, juegas en equipo y descansas a tiempo.

La app sigue el idioma del teléfono: español, inglés o portugués. Cualquier otro idioma usa inglés. Los textos están en `mobile/src/lib/i18n/`.

> Estado: MVP en desarrollo. Todavía no está publicada en Google Play.

## Estructura

| Carpeta | Qué es |
|---|---|
| `mobile/` | App de Expo (React Native, Expo Router). Ver [mobile/README.md](mobile/README.md) |
| `proxy/` | Cloudflare Worker que añade la clave de Riot en el servidor. La app nunca la lleva |
| `web/` | Web pública en tres idiomas: qué hace la app, privacidad y términos. Riot la pide para la clave de producción. Ver [web/README.md](web/README.md) |

## Ramas

| Rama | Qué lleva |
|---|---|
| `main` | La app para publicar, sin modo demo. |
| `develop` | Lo mismo que `main` más el **modo demo** (datos ficticios, sin cuenta de Riot), para probar y mostrar la app. |

`develop` es `main` más un solo commit que agrega el demo. Por eso los cambios van primero a `main` (o a ramas que salen de `main`) y después pasan a `develop`:

```powershell
git checkout develop
git merge main
```

Nunca al revés: si `develop` se fusiona en `main`, el demo entra a `main`.

## Cómo funciona la clave de Riot

- La clave se guarda como **secreto del Worker** (`wrangler secret put RIOT_API_KEY`). No está en el código ni en la app.
- El proxy solo deja pasar los endpoints que usa la app (lista blanca), solo acepta `GET` y guarda en caché las respuestas en el borde de Cloudflare.
- Limita las consultas por instalación de la app y por IP (Rate Limiting de Workers, configurado en `proxy/wrangler.jsonc`), para que nadie agote la cuota de la clave. La app envía un identificador aleatorio de instalación que no se relaciona con la cuenta de Riot.
- La app solo conoce la URL del proxy, que se configura en `mobile/.env` (no se sube al repositorio).

## Puesta en marcha

**1. Proxy**

```powershell
cd proxy
npm install
npx wrangler login
npm run set-key     # pega tu clave de Riot cuando la pida
npm run deploy      # te da la URL del Worker
```

Para probarlo en local, copia `proxy/.dev.vars.example` como `proxy/.dev.vars`, pon tu clave y usa `npm run dev`.

**2. App**

```powershell
cd mobile
npm install
copy .env.example .env   # y pon la URL de tu proxy en EXPO_PUBLIC_API_URL
npx expo start
```

Sin URL de proxy, la app no puede cargar datos de Riot. Para probarla sin cuenta, usa la rama `develop`, que trae el **modo demo**.

**Comprobaciones**

```powershell
cd mobile
npm run typecheck
npm run lint
```

## Reglas que sigue el proyecto

- Arte original: nada de arte de Riot salvo los datos estáticos de Data Dragon.
- Sin MMR, rankings de habilidad ni datos de otros jugadores más allá de lo público.
- El jugador decide: las funciones de bienestar sugieren con datos y nunca cambian su elección.

## Aviso legal

MiMain isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
