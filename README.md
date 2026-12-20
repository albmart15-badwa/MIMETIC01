# MIMETIC — Música Inhumana

Aplicación web de la nave MIMETIC. Exportación del código fuente de la versión publicada el 20 de diciembre de 2026 (6bb26be).

## Funcionalidades

- Interfaz espacial y plano interactivo de 20 estudios.
- NO SOCIO: acceso al contenido público sin registro.
- INEFABLECARD: solicitud y aprobación por AL13NAD0R35.
- AL13N5: códigos de un solo uso, por estudio, con caducidad y vinculación opcional al correo.
- AL13NAD0R35: administración, altas, códigos, roles y permisos; solo superadmin puede elevar roles administrativos.
- Chat privado y convocatoria «¡ALIENS A MÍ!», calendario interno y externo, cinco carteles de ejemplo.
- Gestión de publicaciones, servicios, galería, música, tienda y mEATmetic.

## Desarrollo

Requiere Node.js compatible con las dependencias de package-lock.json y node:sqlite (Node.js 24 recomendado).

```bash
npm ci
npm run build
node worker/test.mjs
```

El frontend se genera en `dist/`; el backend se empaqueta en `dist/server/index.js`. Las pruebas ejecutan las migraciones sobre SQLite en memoria.

La simulación de Alien, aislada de los datos reales, está disponible en `/?vista=alien&seccion=eventos` en la versión hospedada.

## Despliegue independiente (pendiente)

**No publicar este Worker tal cual fuera de ChatGPT Sites.** El servidor actual utiliza Cloudflare Workers, D1 (binding DB), R2 (binding BUCKET) y autenticación gestionada por ChatGPT Sites. Las migraciones están en `drizzle/`.

Para desplegar fuera de Sites, configurar un proveedor de identidad y validarlo en el servidor, crear D1 y R2, aplicar las migraciones y definir la cuenta MIMETIC_OWNER_EMAIL mediante secretos de entorno. No confiar nunca en cabeceras `oai-authenticated-user-*` suministradas por el cliente: en Sites las introduce una pasarela de confianza. GitHub Pages por sí solo no ejecuta este servidor ni permite chat y autenticación funcionales.

El repositorio no contiene identificadores de alojamiento privado, credenciales, correos reales, datos persistentes de producción ni archivos subidos al bucket. La aplicación publicada sigue en su alojamiento original hasta que se complete la adaptación.

## GitHub Pages (solo parte pública)

`.github/workflows/pages.yml` compila el frontend y lo publica en GitHub Pages. Activar en Settings → Pages → Source: **GitHub Actions**. Sin el Worker no hay chat, login ni códigos AL13N5: solo se ve la parte pública con el contenido por defecto.
