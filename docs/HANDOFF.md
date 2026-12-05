# Handoff — www.porcelanosavietnam.com (estado al 05-12-2026)

Nota para retomar el trabajo en una conversación nueva. Leer junto con
`docs/DEPLOY.md`, `docs/ARCHITECTURE.md` y `README.md`.

## Normas de trabajo (acordadas con Javier)
- Todo cambio se revisa primero en el artifact privado de prueba; solo se
  publica en vivo con aprobación explícita de Javier.
- Respuestas en español formal y concisas; no inventar datos; distinguir
  hechos verificados de inferencias.
- Publicación: SIEMPRE dry run primero (`rsync -n -i`) y revisar cualquier
  línea `*deleting` antes del envío real. Comando completo en `docs/DEPLOY.md`.
- Exclusiones obligatorias en el rsync (carpetas subidas a mano al servidor):
  `/javier/`, `/ngoc/`, `/tarjeta-assets/` (tarjetas de contacto digitales),
  además de `.ssh/`, `.cache/`, `.well-known/`, `.user.ini`, `.htaccess`,
  `404.html`, `502.html`, `.DS_Store`. Cualquier carpeta nueva subida a mano
  al servidor debe añadirse a esta lista.

## Estado publicado (verificado en vivo el 05-12-2026)
- Home: `web/home/index.html` → build en `web/site/index.html`.
  Pase de diseño premium (recomendaciones 1–4) y pin interactivo C1 en el hero
  (Noken Lignage N Cross → `#product-prd-n-cross-bath`). Incluye ahora el
  menú y las bandas de Library y News (ver más abajo).
- Tour: `/projects/the-galleria/` — 9 espacios, 35 vistas, 49 productos
  públicos ("49 from Porcelanosa Grupo" en la home).
  Últimos añadidos: Common Bathroom (cb01–03), Bedroom (bd01–03),
  En-suite Bathroom (eb01–03).
- **Library** (`/library/`): catálogo digital Asia 2026 (HTML interactivo +
  PDF descargable), con banda en home y enlace de menú. EN/VI. Publicado y
  verificado en vivo el 05-12-2026 (ver detalle más abajo).
- **News** (`/news/`): listado + ficha de noticia, con banda en home y enlace
  de menú. Primera noticia: "Noken at the H2X Studio Summit, Hanoi" (3 de
  diciembre de 2026, Fairmont Hanoi), 8 fotos. EN/VI. Publicado y verificado
  en vivo el 05-12-2026 (ver detalle más abajo).
- Datos publicados idénticos a los locales (comprobación LIVE_MATCHES_LOCAL).
- Clave de despliegue vigente: `~/.ssh/pv_deploy` (generada e instalada en
  `authorized_keys` de `pvdeploy` el 05-12-2026 vía aaPanel). Recordar que no
  persiste entre sesiones: si falta, regenerar y reinstalar (paso 2 de
  `docs/DEPLOY.md`).
- Verificación post-publicación (05-12-2026, Playwright contra producción):
  home, listado de News, ficha de noticia, Library e interactivo del
  catálogo — 200 OK, sin errores de consola ni recursos fallidos, en
  desktop y móvil, EN y VI. Galería de la ficha (8 fotos, con fade-in al
  hacer scroll) y pila de fotos de cabecera confirmadas con el contenido
  correcto.

## Flujo técnico resumido
1. Editar fuentes: `data/project.json`, `data/catalog.json`,
   `web/content-public.json`, `web/i18n/*`, `web/home/index.html`.
2. Build: `node tools/build-site.mjs` → `web/site/` (termina con el chequeo de
   privacidad FORBIDDEN; no publicar si falla).
3. (Solo en Cowork) Si el build da EPERM al borrar: pedir permiso de borrado para la
   carpeta "Marketing" (device_request_delete_permission; hay que volver a pedirlo en
   cada sesión). En Claude Code no ocurre: el build de 06-12-2026 funcionó sin ello.
4. Vista previa (flujo de Cowork; en Claude Code habrá que definir uno): empaquetar `web/site` → staging al contenedor → servidor local
   + Playwright para capturas → artifact de prueba (publish_files, modo patch).
5. Publicar (solo con aprobación): dry run → rsync real → verificar URLs 200
   (incluidas `/javier/` y `/ngoc/`) con Playwright contra producción.

## Pendientes
- Cuadrícula "Explore by space" de la home: ampliada a 9 espacios (3×3; en móvil la última
  tarjeta ocupa el ancho completo). Hecha el 06-12-2026; pendiente de publicar.
- Recomendación 5 (cierre y contacto): falta decidir Zalo/teléfono, dirección
  del showroom y si se ofrecen visitas con cita.
- Fase 3 del audit de diseño: por valorar.
- Dominio sin www (apex): RESUELTO (ver más abajo; verificado en vivo el 06-12-2026).
  Renovación automática del certificado verificada el 06-12-2026 (tarea cron de aaPanel diaria a
  las 05:51, lista apex y www). Pendiente menor: decidir si se cancela el hosting cPanel
  suspendido (103.77.162.35) con PA Vietnam.
- Revisión por hablante nativo de los textos en vietnamita (titular,
  "Khám phá sản phẩm", nombres de espacios y etiquetas nuevas; además de los
  textos nuevos de Library y News, ver abajo).
- Confirmar el nombre "En-suite Bathroom".
- Confirmar acabados inferidos: Noken Lounge Fluid; acabado negro mate de los
  elementos Oxo.
- Elementos sin vincular: colgador negro en MDT_7350; ducha Square, colgador y
  toallero del Bathroom 2; Butech Pro-Part Caliza.
- Copia de Tour Studio sin actualizar (export/import según README).
- `_claude_review/` puede borrarse cuando Javier quiera.
- Aprobación de HQ del logo "PORCELANOSA Vietnam" (Brand Kit) y del uso de
  marca en la web — pendiente.
- Licencia del fotógrafo para uso web — pendiente de confirmar.
- Indexación: `robots.txt` permite motores de búsqueda; decidir si se cambia
  a `Disallow: /` mientras el sitio no esté listo para buscadores.

## Sección "Library" — PUBLICADA en vivo el 05-12-2026
Decisiones de Javier (04-12-2026): contenido inicial el catálogo digital Asia 2026 en HTML;
formato decidido caso por caso (HTML interactivo, PDF o enlace); acceso abierto sin registro;
EN/VI como el resto de la web. Aprobación de la vista previa: 05-12-2026.

Qué se ha hecho:
- Página `/library/` (EN/VI) generada por el build desde `web/library/library.json`
  y la plantilla `web/library/index.html` (reutiliza los estilos de la home: una sola fuente).
- Catálogo en `/library/stock-catalogue-asia-2026/` = "versión carpeta" del catálogo digital
  (index.html + assets/, imágenes bajo demanda) + PDF original (46 MB) con botón de descarga.
- Home: enlace "Library" en el menú y banda "Catalogues and publications" entre Brands y Contact,
  generada desde el mismo JSON (publicación con `featured: true`).
- Sitemap: /library/ y /library/stock-catalogue-asia-2026/.
- Chequeo de privacidad: `.pdf` permitido solo dentro de library/; bloqueo de listas de
  precios / documentos internos (nombre de archivo y texto) en library/.
- Comprobado con Playwright: desktop y móvil, EN y VI, sin errores de consola ni recursos 404
  (vista previa y, el 05-12-2026, también en producción).

Pendientes de la Library:
- Revisión nativa de los textos en vietnamita nuevos (Thư viện, Catalogue và ấn phẩm, etc.).
- El catálogo solo existe en inglés (se indica "English / Tiếng Anh" en la ficha).
- Enlace de vuelta "← Library" en la cabecera fija del catálogo: lo inyecta el build
  solo en la copia publicada (campo `back` en library.json); el original de Marketing/Library no cambia.
  En móvil (≤520 px) solo se ve la flecha.
- Cómo añadir una publicación: ver `docs/ARCHITECTURE.md` §11.

## Sección "News" — PUBLICADA en vivo el 05-12-2026
Decisiones de Javier (05-12-2026): scroll cronológico tipo blog (no fichas tipo Library);
fotos ampliables con zoom (lightbox); 3 destacados en home; URL propia por noticia
(compartible en redes/WhatsApp); EN/VI como el resto de la web.

Qué se ha hecho:
- Página `/news/` (listado, EN/VI) + una página propia por noticia
  (`/news/<id>/index.html`), generadas por el build desde `web/news/news.json` y las
  plantillas `web/news/index.html` (listado) y `web/news/post.html` (ficha), reutilizando
  los estilos de la home (una sola fuente, como Library).
- Home: enlace "News" en el menú (entre Library y Contact) y banda "Latest news" entre
  Library y Contact, con las 3 noticias más recientes (sin campo `featured` manual, a
  diferencia de Library: siempre las 3 últimas por fecha).
- Ficha de noticia: breadcrumb "← News" sobre el titular, categoría · fecha · ubicación
  opcional, título, resumen, pila de hasta 4 fotos de cabecera (portada = foto elegida por
  Javier), cuerpo en párrafos, y debajo del cuerpo la galería completa de fotos (8 fotos en
  la primera noticia) con lightbox propio (JS vanilla, sin dependencias): clic para ampliar,
  flechas anterior/siguiente, teclado, cierre con Esc, bloqueo de scroll y leyenda bilingüe
  por foto.
- Portada (home / listado / pila de cabecera): fichero independiente hecho a mano
  (`web/news/covers/<id>-{640,960}.webp` + `<id>-og.jpg`), no derivado automáticamente del
  array de fotos — para cambiarla hay que regenerar estos 3 ficheros (recorte con
  ImageMagick, gravity elegido a ojo) y actualizar `p.cover` en news.json (solo afecta al
  texto alternativo, no a qué fichero se usa).
- Metadatos Open Graph y URL canónica por noticia (título, resumen, imagen de portada
  dedicada 1200×630).
- Sitemap: /news/ y una entrada por noticia.
- Convención de recursos por noticia: `web/news/covers/<id>-{640,960}.webp` + `<id>-og.jpg`
  (portadas, se preparan a mano como en Library) y `web/news/photos/<id>/NN-{640,1280,1920}.webp`
  (fotos de la galería, varios tamaños para `srcset`).
- Primera noticia: "Noken at the H2X Studio Summit, Hanoi" (3 de diciembre de 2026, Fairmont
  Hanoi), 8 fotos. Texto EN/VI redactado por Claude a partir de las fotos y de la nota ya
  guardada sobre el evento; aprobado por Javier el 05-12-2026 tal cual estaba.
- Comprobado con Playwright: desktop y móvil, EN y VI, home + listado + ficha + lightbox
  (abrir, anterior/siguiente, cerrar), sin errores de consola ni recursos 404 (vista previa
  y, el 05-12-2026, también en producción).

Decisiones técnicas tomadas sin consultar (aplicando criterio razonable; a confirmar o
corregir por Javier):
- Lightbox simple con navegación anterior/siguiente dentro de las fotos de esa misma
  noticia (no carrusel entre noticias distintas).
- Los 3 destacados de home son siempre las 3 noticias más recientes (sin campo `featured`
  manual); si Javier prefiere elegir a mano cuáles aparecen, es un cambio sencillo.
- Sin paginación en el listado `/news/` (scroll único); a revisar si el listado crece mucho.

Pendientes de News:
- Revisión por hablante nativo del texto en vietnamita de la primera noticia.
- Flujo de publicación de noticias futuras: carpeta decidida en
  `Javier Carda - Claude/Porcelanosa Vietnam/Marketing/News/<fecha>_<slug>/` con fotos y,
  opcionalmente, un `notas.txt` (o se dicta el texto en el chat); pendiente de usarlo una
  segunda vez para confirmar que el flujo es cómodo para Javier.
- Cómo añadir una noticia nueva: ver `docs/ARCHITECTURE.md` §12 (documentada el 06-12-2026).

## Reorganización: la web sale de "The GalleriaApartment" (05-12-2026)
Hecho: todo el código y los datos de la web (home, Library, News y el tour de
The Galleria) se copiaron de `The GalleriaApartment/tour/` a esta nueva
ubicación, `Marketing/Web/`. Estructura interna sin cambios (`web/`, `data/`,
`assets/`, `tools/`, `src/`, `docs/`, `tourstudio/`). La carpeta ya no cuelga
del proyecto del apartamento: es su propio proyecto, hermano de Library y News
(de donde ambas ya tomaban sus fuentes).

Verificado tras el traslado:
- Copia íntegra: 1324 archivos / 205 MB en origen y destino, coincide.
- Build desde la nueva ruta (`node tools/build-site.mjs`): OK — 530 archivos,
  88.4 MB; 35 vistas / 180 puntos / 49 productos del tour; 1 publicación en
  Library; 1 noticia en News. Mismos números que antes del traslado.
- `docs/DEPLOY.md` actualizado: el rsync ahora parte de
  `$HOME/mnt/Marketing/Web/web/site/`.
- `docs/ARCHITECTURE.md` actualizado: el proyecto ya no es
  `The GalleriaApartment/tour/`, es `Marketing/Web/`. Las fotos originales del
  apartamento (en bruto) siguen en `The GalleriaApartment/` — eso NO se movió,
  solo el código y los datos ya procesados.
- Repositorio Git local inicializado en `Marketing/Web/` (primer commit hecho).
  Decisión pendiente de confirmar con Javier: NO se creó repositorio en GitHub
  (no hay `gh` instalado/autenticado en su Mac); se asumió Git local por ahora,
  a la espera de confirmación. Recomendado crear el remoto en GitHub cuando se
  pase a trabajar con Claude Code.

Pendiente de decisión de Javier:
- Borrar o no la copia original en `The GalleriaApartment/tour/` (205 MB,
  redundante tras la verificación). No se ha borrado sin su confirmación
  explícita.
- Confirmar (o cambiar) la decisión de Git local vs. Git+GitHub.

## Problema detectado y pendiente de resolver: porcelanosavietnam.com sin "www" (05-12-2026)
FACT (verificado con `dig` y captura de pantalla de Javier):
- `porcelanosavietnam.com` (ápex) → A record `103.77.162.35` → sirve una
  página "Account Suspended" de un hosting cPanel (`/cgi-sys/suspendedpage.cgi`).
- `www.porcelanosavietnam.com` → A record `27.0.15.162` → el VPS real (aaPanel),
  donde vive la web actual. Funciona correctamente.
- Servidores DNS (NS) del dominio: `dnssec1.pavietnam.vn`, `dnssec2.pavietnam.vn`,
  `dnssecbak.pavietnam.net` → la zona DNS se gestiona en P.A Vietnam.

INTERPRETACIÓN (no verificado, muy probable): el registro A del dominio raíz
apunta todavía a un hosting compartido (cPanel) antiguo/no usado, probablemente
el que se incluyó al registrar el dominio en P.A Vietnam, y ese hosting está
suspendido (impago, caducidad de prueba, etc.). Es independiente del VPS donde
vive la web real.

RECOMENDACIÓN (2 pasos, no ejecutados — requieren acción de Javier/acceso a
paneles a los que Claude no tiene credenciales):
1. En el panel de P.A Vietnam donde se gestiona la zona DNS del dominio,
   cambiar el registro A del dominio raíz (`@`) de `103.77.162.35` a
   `27.0.15.162` (el mismo que usa `www`).
2. Una vez propague el DNS, en aaPanel: añadir `porcelanosavietnam.com` (sin
   www) como alias del sitio o crear una regla de redirección 301 hacia
   `https://www.porcelanosavietnam.com`, y emitir/ampliar el certificado SSL
   para que cubra también el dominio raíz.
Pendiente: Javier decide cuándo hacer el cambio de DNS; Claude puede preparar
el paso 2 en aaPanel cuando se reconecte.

## Resolución del apex domain (05-12-2026) — en curso
1. DNS (P.A Vietnam): Javier cambió `@`, `mail` y `ftp` de `103.77.162.35` a
   `27.0.15.162`. Verificado en el servidor autoritativo (`dig @dnssec1.pavietnam.vn`).
2. aaPanel — hecho:
   - `porcelanosavietnam.com` (sin www) añadido como dominio del sitio
     `www.porcelanosavietnam.com` (Domain Manager).
   - Redirección 301 creada: `porcelanosavietnam.com` → `https://www.porcelanosavietnam.com`,
     con "Keep URI param" activado (conserva rutas como /library/, /news/...).
     Estado: Running.
3. aaPanel — pendiente de decisión de Javier: el certificado SSL activo
   ("Other certificate", marca "YR1", vence 2027-02-24) solo cubre
   `www.porcelanosavietnam.com`. Para que el dominio raíz no dé aviso de
   certificado no seguro antes de redirigir, hace falta un certificado que
   cubra también `porcelanosavietnam.com`. Hay una pestaña "Let's Encrypt"
   disponible (gratuita) con un botón "Renewal SSL" — no se ha pulsado: hay
   que confirmar si sustituye al certificado "Other certificate" actual (que
   podría ser de pago) antes de aplicarlo.

## SSL del dominio raíz: bloqueo encontrado (05-12-2026)
Javier confirmó sustituir el certificado por uno de Let's Encrypt que cubra ambos
dominios. Al intentarlo en aaPanel (SSL → Let's Encrypt → "Renewal SSL") el panel
respondió: "SSL Certificate is less than 30 days, no need to renew!" — bloquea la
renovación porque el certificado activo aún tiene 80 días de validez; no hay en esta
versión de aaPanel una pestaña separada para "solicitar un certificado nuevo con
otros dominios" una vez que ya hay un certificado desplegado (revisado: Current Certs,
Business certificate, Let's Encrypt y Certificate holder — ninguna ofrece ese flujo
sin desactivar antes el SSL actual).
No se ha desactivado el SSL de www.porcelanosavietnam.com: eso cortaría HTTPS en el
sitio en producción durante el tiempo que tarde en emitirse el nuevo certificado.
Pendiente de decisión de Javier.

## SSL del dominio raíz: resuelto (05-12-2026)
Siguiendo la instrucción de Javier ("sustituye"), se desactivó temporalmente el
certificado anterior (sin tráfico relevante en ese momento) para poder emitir uno
nuevo con Let's Encrypt que cubriera ambos dominios: aaPanel solo permite "Renewal"
desde la pestaña Let's Encrypt cuando el certificado activo tiene menos de 30 días
de validez, y no ofrecía otra vía para solicitar un certificado nuevo con una lista
de dominios distinta mientras había uno ya desplegado.
Nuevo certificado: Let's Encrypt, dominios porcelanosavietnam.com +
www.porcelanosavietnam.com, válido hasta 2027-03-05. Force HTTPS reactivado.

Durante la verificación final se detectó un bug en la regla de redirección 301
(apex -> www): el campo "Target URL" tenía el valor duplicado/corrupto
"https://www.porcelanosavietnam.comhttps//www.porcelanosavietnam.com/", probablemente
por un error de edición anterior en ese mismo campo (ver nota previa sobre el
autocompletado de https:// -> http://). Corregido a "https://www.porcelanosavietnam.com"
limpio.

Verificación final (simulando ya la resolución DNS correcta, aún en propagación en el
Mac de Javier en el momento de esta prueba):
- https://porcelanosavietnam.com/            -> 301 -> https://www.porcelanosavietnam.com/
- https://porcelanosavietnam.com/library/     -> 301 -> https://www.porcelanosavietnam.com/library/ -> 200
- Certificado servido por el VPS para el apex: Let's Encrypt (CN=porcelanosavietnam.com), verifica OK.

Pendiente solo de propagación de DNS en el resto de resolutores de Internet (no es
una tarea, se resuelve sola). Con esto, los tres puntos de la petición original de
Javier quedan resueltos: (1) reorganización de carpetas (Web como madre de
Library/News/Tour), (2) visualización y enlace de porcelanosavietnam.com corregidos.
Queda pendiente (3): pasar a Claude Code los temas de código de la web.

## Cierre de la reorganización y del incidente de porcelanosavietnam.com (05-12-2026)
Los tres puntos de la petición original de Javier quedan resueltos:
1. Reorganización de carpetas: Web es ahora la madre de Library/News/Tour, fuera de
   The GalleriaApartment. Copia antigua en The GalleriaApartment/tour/ eliminada
   (confirmado por Javier, verificada previamente como idéntica).
2. Visualización y enlace de porcelanosavietnam.com: corregidos (DNS, redirección
   301, certificado SSL cubriendo ambos dominios, bug de URL duplicada en la
   redirección corregido).
3. Repositorio en GitHub: creado por Javier (privado), remote "origin" configurado,
   rama renombrada a "main" y publicada (push realizado por Javier con su propio
   token, como corresponde). https://github.com/n5qskdg7c5-stack/porcelanosa-vietnam-web

A partir de aquí, los temas de código de la web se tratan en Claude Code sobre este
mismo repositorio.

## Sesión de Claude Code del 06-12-2026: revisión de documentación
- Build local OK (exit 0): 530 archivos, 88.4 MB, 35 vistas / 180 puntos / 49 productos,
  1 publicación en Library, 1 noticia. Git: `main` = `origin/main`, árbol limpio al empezar.
- Verificado en vivo (solo lectura): `porcelanosavietnam.com` y `www` resuelven a 27.0.15.162
  (también en el servidor autoritativo); el apex responde 301 a
  `https://www.porcelanosavietnam.com/library/` conservando la ruta; certificado Let's Encrypt con
  SAN apex + www, vence 2027-03-05; `/library/`, `/news/` y `/projects/the-galleria/` devuelven 200.
- La clave `~/.ssh/pv_deploy` NO existe en este Mac: antes de publicar hay que generarla e
  instalarla (paso 2 de `docs/DEPLOY.md`).
- `docs/DEPLOY.md` actualizado (apex, certificado, Library/News publicadas, rsync con `$SITE_DIR`
  en lugar de la ruta de Cowork) y `docs/ARCHITECTURE.md` (9 espacios / 35 vistas, nueva §12 News).
- Regla de reparto: `DEPLOY.md` = procedimientos; estado y fechas = este fichero.
- Los temas de código de la web se trabajan ahora en Claude Code sobre `Marketing/Web/`.
- PUBLICADO en producción el 06-12-2026: menú hamburguesa (≤900 px) en home, Library y News
  (commit `b6f3c3e`). Dry-run previo: 0 `*deleting`, 4 ficheros con cambio de contenido; tras la
  subida, 200 OK en home, Library, News, ficha, tour, `/javier/` y `/ngoc/`, y menú verificado en móvil.
- Clave `~/.ssh/pv_deploy` regenerada e instalada (ver `docs/DEPLOY.md`). En `authorized_keys` sigue la
  clave antigua del 05-12 (su privada ya no existe): se puede eliminar.
- `openrsync` de macOS no admite `--chmod`: normalizar permisos de `web/site/` antes de subir (ver `DEPLOY.md`).
- Pendiente: la ficha de noticia no tiene menú por diseño (solo logo, idioma y "← News").
- 06-12-2026: `tools/build-site.mjs` normaliza ya los permisos de `web/site/` (dirs 755, ficheros 644):
  no hace falta `chmod` manual ni `--chmod` en el rsync.
- 06-12-2026: al ejecutar a mano la tarea de renovación SSL de aaPanel, también procesó la
  renovación del certificado IP del propio panel (27.0.15.162); es su comportamiento normal.
