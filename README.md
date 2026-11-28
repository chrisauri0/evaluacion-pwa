# UTEQGram (Angular 21 · PWA)

Red social de momentos del campus UTEQ. Pantallas: Inicio (feed), Nueva publicación (con cámara),
Detalle y Ayuda. Datos remotos (Firebase Realtime Database), locales y offline (IndexedDB),
notificaciones y cámara del dispositivo.

## Requisitos
- Node.js 22 y pnpm

## Comandos
```bash
pnpm install        # si pnpm avisa de scripts ignorados: pnpm approve-builds
pnpm start          # desarrollo en http://localhost:4200 (sin service worker)
pnpm build          # build de producción en dist/uteqgram (incluye service worker)
pnpm serve:prod     # sirve dist/uteqgram en http://localhost:8080 para probar la PWA completa
```
La cámara y el service worker solo funcionan en `localhost` o con HTTPS.

## Estructura
```
src/app/
  app.ts, app.routes.ts, app.config.ts   shell, rutas (carga diferida) y providers
  pages/        home, new-post, post-detail, help
  services/     posts (remoto + local + cola offline), local-db (IndexedDB), camera,
                notification, install, connectivity, toast
public/         manifest.webmanifest, iconos e imágenes
ngsw-config.json   qué guarda el service worker en caché
netlify.toml / firebase.json   despliegue
```

## Datos
- Remoto: `https://prac9-db-sync-default-rtdb.firebaseio.com/posts.json` (cambia la URL en `src/app/config.ts`).
- Local: IndexedDB `uteqgram-db` → `posts` (caché) y `outbox` (publicaciones sin enviar).
- Offline: el shell de la app lo guarda el service worker; sin red se muestra la caché y las
  publicaciones nuevas van a `outbox` y se envían al volver la conexión.

## Despliegue
- **Netlify:** conectar el repositorio (usa `netlify.toml`) o `pnpm build` y arrastrar la carpeta `dist/uteqgram` a app.netlify.com/drop.
- **Firebase Hosting:** `firebase login`, `firebase init hosting` (carpeta pública `dist/uteqgram`, SPA: sí, no sobrescribir `firebase.json`), `pnpm build`, `firebase deploy`.
