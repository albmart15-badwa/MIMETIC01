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


## Tripulación pública desde Google Sheets

El plano muestra la tripulación por estudio y el mando de la nave nodriza (00). `public/crew.json` contiene un listado inicial público de alias sin correo. Esto no concede acceso, no sustituye los códigos AL13N5 ni cambia roles del Worker.

Para sincronizar automáticamente en GitHub Pages: habilita la API de Google Sheets en un proyecto de Google Cloud, crea una cuenta de servicio y comparte únicamente el registro privado con su correo como **lector**. En Settings → Secrets and variables → Actions añade `MIMETIC_SHEET_ID` (ID del documento) y `GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON` (JSON de credenciales). No guardes esos valores en el repositorio ni en Vite. El workflow actualiza el listado cada hora y al publicar. Sin los secretos se muestra el listado inicial.

El script solo solicita columnas C, E:G y K:L de AL13N5 y exporta nombre, número de estudio, relación, liderazgo, actividad pública y enlace HTTPS público; omite bajas, suspendidos, rechazados y pendientes. El estado vacío se trata como ficha de tripulación publicada, no como permiso de acceso. Los datos publicados son visibles por cualquiera con acceso a Pages; no publicar nombres privados en esta hoja de tripulación. No se lee la columna de correo ni las pestañas de administradores o socios.


En la hoja AL13N5, completa K (Actividad pública) y L (Contacto público HTTPS) para cada ficha. Estos dos campos son expresamente públicos. El 00 se muestra como un directorio de mando, sin conceder una nueva membresía o rol del servidor. El botón de contacto abre el chat general con un borrador, no un mensaje privado; si el perfil dispone de un enlace público HTTPS, también aparece. El carrusel usa todas las publicaciones y ofertas públicas del Worker, sin alterar sus permisos.

## Vista de prueba de alienador

`?vista=alienador` abre el panel AL13NAD0R35 como superadministrador de demostración. Las solicitudes, códigos, roles, medios y demás cambios son ficticios y se guardan exclusivamente en memoria de la sesión. No concede permisos reales ni sustituye un servidor autenticado. Al recargar se reinicia la demostración.
