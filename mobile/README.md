# MiMain (app móvil)

App de Expo SDK 58 y React Native con Expo Router. Puesta en marcha del proxy y de la app: [`../README.md`](../README.md).

## Comandos

```powershell
npx expo start          # desarrollo (escanea el QR con Expo Go)
npx expo start --web    # vista en el navegador
npm run typecheck       # TypeScript
npx expo lint           # lint
```

## Estructura

- `src/app/` — pantallas: `login`, `home` (campeón principal), `history`, `stress` y `pet` (Mimo).
- `src/components/` — tarjeta del campeón, emblema de rango, fila de partida, arte y tarjeta de Mimo, splash y botones.
- `src/lib/` — cliente de Riot (vía proxy), Data Dragon, análisis (campeón principal, sesión y nivel de estrés), reglas de Mimo (`pet.ts`, lógica pura) y su guardado (`petStore.ts`), datos de la demo y tema.
- `.env` — `EXPO_PUBLIC_API_URL` con la URL del proxy; si está vacío, solo funciona el modo demo.
