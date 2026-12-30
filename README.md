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

## Despliegue independiente en Railway
El servidor Node 24 (server/index.mjs) usa SQLite y almacenamiento local en DATA_DIR. El Dockerfile compila Vite y arranca el servidor. Monta un volumen persistente en /data. Define PUBLIC_URL, MIMETIC_OWNER_EMAIL y, para una base nueva, MIMETIC_BOOTSTRAP_INVITES como variables privadas. No se confía en cabeceras de identidad enviadas por clientes: se validan las sesiones internas con cookie y los permisos del Worker. Los enlaces de activación son de un solo uso. El acceso por correo requiere RESEND_API_KEY y MAIL_FROM de un dominio verificado. Nunca se almacenan credenciales en el frontend o el repositorio.

## GitHub Pages (solo parte pública)

`.github/workflows/pages.yml` compila el frontend y lo publica en GitHub Pages. Activar en Settings → Pages → Source: **GitHub Actions**. Sin el Worker no hay chat, login ni códigos AL13N5: solo se ve la parte pública con el contenido por defecto.


## Tripulación pública desde Google Sheets

El plano muestra la tripulación por estudio y el mando de la nave nodriza (00). `public/crew.json` contiene un listado inicial público de alias sin correo. Esto no concede acceso, no sustituye los códigos AL13N5 ni cambia roles del Worker.

Para sincronizar automáticamente en GitHub Pages: habilita la API de Google Sheets en un proyecto de Google Cloud, crea una cuenta de servicio y comparte únicamente el registro privado con su correo como **lector**. En Settings → Secrets and variables → Actions añade `MIMETIC_SHEET_ID` (ID del documento) y `GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON` (JSON de credenciales). No guardes esos valores en el repositorio ni en Vite. El workflow actualiza el listado cada hora y al publicar. Sin los secretos se muestra el listado inicial.

El script solo solicita columnas C, E:G y K:L de AL13N5 y exporta nombre, número de estudio, relación, liderazgo, actividad pública y enlace HTTPS público; omite bajas, suspendidos, rechazados y pendientes. El estado vacío se trata como ficha de tripulación publicada, no como permiso de acceso. Los datos publicados son visibles por cualquiera con acceso a Pages; no publicar nombres privados en esta hoja de tripulación. No se lee la columna de correo ni las pestañas de administradores o socios.


En la hoja AL13N5, completa K (Actividad pública) y L (Contacto público HTTPS) para cada ficha. Estos dos campos son expresamente públicos. El 00 se muestra como un directorio de mando, sin conceder una nueva membresía o rol del servidor. El botón de contacto abre el chat general con un borrador, no un mensaje privado; si el perfil dispone de un enlace público HTTPS, también aparece. El carrusel usa todas las publicaciones y ofertas públicas del Worker, sin alterar sus permisos.

## Vista de prueba de alienador

`?vista=alienador` abre el panel AL13NAD0R35 como superadministrador de demostración. Las solicitudes, códigos, roles, medios y demás cambios son ficticios y se guardan exclusivamente en memoria de la sesión. No concede permisos reales ni sustituye un servidor autenticado. Al recargar se reinicia la demostración.

## Sincronización en la nave alojada

En Railway → servicio mimetic → Variables, configura MIMETIC_SHEET_ID y GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON (cuenta de servicio de Google Cloud con acceso de lector al documento concreto). El servidor actualiza cada 15 minutos las fichas públicas AL13N5, mantiene la última versión correcta en el volumen y ofrece un botón de sincronización manual bajo Control → Accesos. Sin credenciales conserva el listado inicial. Cambiar una ficha del directorio no cambia permisos de acceso: estos se gestionan con la autorización del servidor.

## Correo gratuito desde Gmail (sin dominio propio)

Alternativa a Resend para la beta: una cuenta de Gmail dedicada y un proyecto privado de Google Apps Script ejecutan `integrations/gmail-bridge.gs`. No es necesario desplegar una aplicación web pública ni guardar una contraseña de Gmail. El script consulta una cola de MIMETIC por HTTPS una vez por minuto y envía exclusivamente los enlaces de acceso solicitados. El servidor mantiene los permisos del Worker, los enlaces son de un solo uso y caducan a los 15 minutos. El límite de la cola es 75 solicitudes por 24 horas, por debajo de la cuota de 100 destinatarios diarios de Apps Script para cuentas personales.

1. En Railway, variable privada `GMAIL_BRIDGE_SECRET`: generar una cadena aleatoria de al menos 32 caracteres. No colocarla en GitHub ni en el frontend.
2. En la cuenta Gmail destinada a MIMETIC, crear un proyecto en https://script.google.com/ y copiar el contenido de `integrations/gmail-bridge.gs`.
3. En Configuración del proyecto → Propiedades de secuencia de comandos, añadir `MIMETIC_MAIL_SECRET` con el mismo valor de Railway.
4. Seleccionar la función `instalar` y ejecutarla una vez. Autorizar el envío de correo y las conexiones HTTPS. Esto instala el disparador privado de un minuto.
5. La opción de enlace por correo aparece cuando el servidor recibe la primera consulta autenticada. Comprobar con una cuenta de prueba. Si no llega el correo, revisar spam y solicitar otro enlace pasado un minuto; el servidor no registra el contenido de los mensajes ni el secreto.

El remitente es la cuenta Gmail que instala el disparador. No hay envío hasta que el propietario lo autorice. Si se desconecta o agota su cuota, el acceso con contraseña y las invitaciones manuales siguen funcionando.

## Perfiles editables y NFC
Cada cuenta del servidor tiene su propia ficha, editable desde Mi acceso. Los AL13NAD0R35 pueden editar todas las fichas desde Control → Perfiles de usuarios. El ID NFC no cambia al modificar alias, biografía, foto o contacto. La publicación del directorio requiere un estudio vinculado; Fer conserva su ficha inicial sin correo. El servidor calcula los permisos con el Worker y no acepta cambios de categoría ni de estudio desde el editor de perfil. El correo vinculado es privado. Las ediciones web de la ficha tienen prioridad sobre la importación pública de Sheets; no se escriben de vuelta en la hoja. Los enlaces NFC de GitHub Pages redirigen a la ficha viva de Railway.

La administración puede renovar una invitación pendiente sin cambiar la contraseña de una cuenta ya activada. Los códigos de invitación son de un solo uso, caducan en siete días y nunca se guardan en claro en la base de datos.

### Aplicación instalable (PWA)

La aplicación oficial se instala desde la [web en vivo](https://mimetic-production.up.railway.app/) pulsando **Instalar app**. Android/Chrome o Edge pueden mostrar un diálogo nativo; en iPhone/iPad abrir Safari y usar Compartir → Añadir a pantalla de inicio. El espejo de GitHub Pages no anuncia la instalación porque no dispone del servidor de usuarios.

Se mantiene el mismo inicio de sesión y los roles existentes. La aplicación necesita internet para sus operaciones; el service worker solo conserva una pantalla offline genérica, nunca respuestas de API, fotos de usuarios ni datos de sesión.

### Notificaciones de chat y eventos
En Railway, los socios con sesión iniciada disponen de una campana de avisos. Los mensajes se notifican exclusivamente a integrantes del canal (no al remitente); los eventos publicados y las convocatorias respetan su audiencia, incluso cuando cambian de visibilidad. Los borradores no generan avisos. El historial de avisos se conserva 30 días en SQLite. El usuario puede habilitar Web Push desde la campana en cada dispositivo y deshabilitarlo cuando quiera; en iOS/iPadOS se necesita instalar la web en la pantalla de inicio. El servidor genera y conserva las claves VAPID en el volumen de datos existente, sin servicio de correo ni proveedor de pago adicional. Las suscripciones quedan ligadas a una sesión válida; al cerrar sesión o caducar se deben reactivar. La entrega push depende del navegador y la red, pero el aviso permanece en la bandeja. Los avisos del sistema no contienen nombres, textos de chat ni detalles de eventos.
