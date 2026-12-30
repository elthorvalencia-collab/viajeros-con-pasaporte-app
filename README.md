# Viajeros con Pasaporte v1.5

PWA original de **Héctor Valencia** (© 2026) para seguir rutas históricas
reales de ballenas, aves, tortugas y tiburones de estudios científicos
abiertos o autorizados. Rutas generalizadas (~0.1°) y con retraso protector:
sin ubicación en vivo ni predicciones.

## Cómo se usa
Servir la carpeta con cualquier servidor estático (o GitHub Pages) y abrir
`index.html`. La app carga `data/travelers.json` con el esquema:
`meta`, `sources[{id,title,authors,year,doi,license,licenseUrl,study,url}]`,
`travelers[{id,nickname,speciesEs,speciesSci,type,realId,sex,age,zone,sourceId,story,start,end,points[[lat,lon,ISO]],stamps[]}]`.
Si la carga falla, muestra error honesto con reintento.

## Funciones
**v1.5:** códigos de regalo 🎁 completos (panel 👑 dueño genera pase eligiendo plan Explorador Premium/Ficha patrocinada/Aula/Negocio del Golfo, duración 30 días/6 meses/1 año/sin vencimiento, usos y nota; código corto VCP-XXXX-XXXX-XXXX con checksum firmado validable sin internet, copiar/compartir por WhatsApp con mensaje listo, lista en ese celular y apagar localmente; pantalla «🎁 Tengo un código de regalo» en portada, Mi pasaporte y Escuelas/patrocinadores, plan activo y vencimiento por perfil, pase de dueño gratis visible; control anti-reuso entre celulares con servidor después, sin fingirlo) + intro oficial Héctor Valencia v22.4 (`js/hv-intro.js`): fluida en celular modesto (calidad adaptativa), audio limpio con entrada suave y vertical completa sin zoom exagerado; misma escena, un solo ovni y «Brisa del Golfo». Arregla trabas, audio raro y zoom vertical de la v22.3.

**v1.4:** intro oficial Héctor Valencia v22.3 (`js/hv-intro.js`, © 2026 Héctor Valencia) al abrir: un solo ovni, música «Brisa del Golfo» que suena al primer toque, sin saludo, final suave, orientación automática vertical/horizontal, botón Saltar y sin bloquear la app (9.8 s; más corto al reabrir en la misma sesión).

**v1.3:** 28 viajeros reales de 17 fuentes abiertas (CC0/CC BY con crédito y DOI), mapa vivo honesto (temporadas por mes, «esta semana hace años», clima público de Tampico con Open-Meteo y respaldo sin internet, avisos de favoritos), juego familiar (niveles de explorador, álbum por especie, misiones semanales, sellos especiales, tarjeta PNG de mi pasaporte, ranking local declarado), modo aula con código de clase, «patrocina una ficha, no un animal» con precios propuesta accesibles por confirmar, y respaldo/importar pasaporte con código para pasar a otro celular (sincronización automática en preparación, sin fingir servidor). Kit Play Store e INDAUTOR/IMPI en `kit-lanzamiento/` sin publicar ni pagar.

Portada con ilustraciones realistas originales por especie (etiquetadas
«ilustración de la especie»), EXPLORAR, mapa con rutas de colores (respaldo
dibujado sin internet; tiles OpenStreetMap opcionales con atribución),
filtros Todos/Ballenas/Aves/Tortugas/Tiburones (tarjeta honesta si no hay
tiburón autorizado), buscador y orden, pasaporte individual con clave real y
apodo de la app, sello de confianza (licencia, retraso, generalización, DOI),
reproducción del viaje, gráficas calculadas, cercanía histórica a Tampico,
comparador con carrera justa km/día, resumen inteligente calculado y
etiquetado, voz, sonido opcional sin autoplay, compartir y tarjeta PNG.
Entrada como en las demás apps de Héctor: invitado con nombre y avatar,
usuario personal con PIN (huella con sal SHA-256, nunca PIN plano),
WhatsApp local enmascarado (solo últimos 4 en pantalla, sin SMS), Google
encendido (proyecto `viajeros-con-pasaporte` a nombre de Héctor Valencia,
OAuth en producción; en el APK abre la versión web segura) y Facebook
honesto «en registro» hasta tener App ID. Perfiles locales separados,
sin servidor ni tokens guardados, favoritos, sellos, álbum, reto diario con código familiar, viajero
del día, modo escuela/proyector, hoja imprimible, diario por fecha, ruta
gemela humano–animal, guardián de privacidad, viaje en el tiempo
sincronizado, «¿Quién pasó cerca de Tampico?» (50/100/300 km), accesibilidad
(texto grande/alto contraste), es/en, escuelas y patrocinadores con precios
propuesta por confirmar editables por el perfil dueño local, privacidad,
términos y fuentes. PWA instalable con service worker offline v1.5 y aviso
de actualización.

## Estructura
- `index.html`, `css/styles.css`, `js/app.js`, `js/auth-config.js`,
  `js/hv-intro.js` (intro oficial v22.4) — la app
  (sin librerías; auth-config solo trae IDs públicos, nunca secretos).
- `img/` — ilustraciones WebP optimizadas por especie (400/720) y portada.
- `icons/` — iconos 192/512/maskable/apple.
- `manifest.webmanifest`, `sw.js` — PWA y offline.
- `privacidad.html`, `terminos.html`, `fuentes.html` — páginas legales.
- `data/travelers.json`, `FUENTES.md` — datos y fuentes (otro agente).
- `LICENSE`, `AUTORIA.md` — derechos de Héctor Valencia.

## Publicación v1.5
- App web / iPhone: https://elthorvalencia-collab.github.io/viajeros-con-pasaporte-app/
- Descarga: https://elthorvalencia-collab.github.io/viajeros-con-pasaporte-app/descarga.html
- APK Android v1.5: https://github.com/elthorvalencia-collab/viajeros-con-pasaporte-app/releases/download/v1.5/viajeros-con-pasaporte.apk
- El workflow `.github/workflows/publicar.yml` restaura imágenes y el APK ya
  firmado desde `assets.b64.json`/`apk.b64` (la subida por conector solo
  acepta texto), despliega GitHub Pages y publica la Release v1.5.
- `scripts/build-apk.sh` recompila el APK localmente con aapt2/javac/d8 y la
  llave fija privada de Héctor (fuera del repo, rutas por variables KEYSTORE
  y KEY_PASS_FILE).


v1.6 REALISMO (2026-12-30): ilustraciones realistas originales nuevas del Golfo/Tampico, presentación animada con narración es-MX del dispositivo y subtítulos, ambiente marino original generado en la app. © 2026 Héctor Valencia.
