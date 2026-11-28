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

- `src/app/` — pantallas: `login`, `home` (campeón principal), `history`, `stress` y `pet` (Clona, la mascota).
- `src/components/` — tarjeta del campeón, emblema de rango, fila de partida, arte y tarjeta de la mascota, splash y botones.
- `src/lib/` — cliente de Riot (vía proxy), Data Dragon, análisis (campeón principal, sesión y nivel de estrés), reglas de la mascota (`pet.ts`, lógica pura) y su guardado (`petStore.ts`), pedidos HTTP con errores tipados (`http.ts`), «Entrar con Riot» (`rso.ts`, con su pantalla de vuelta `app/rso.tsx`), datos del modo demo (`demo.ts`, solo en esta rama) y tema.
- `src/lib/i18n/` — textos en español (`es.ts`, la base), inglés y portugués. La app usa el idioma del teléfono; en la web de desarrollo, `?lang=en` fuerza otro.
- `src/components/PetArt.tsx` y `src/components/pet/parts.tsx` — la mascota animada por capas (Reanimated), con volumen, alas de hojas y capa de pétalos: 9 formas, 4 de ellas de Plus, cada una con su movimiento especial. Su nombre está en `pet.name` de cada idioma.
- `.env` — `EXPO_PUBLIC_API_URL` con la URL del proxy; si está vacío, solo funciona el modo demo.
