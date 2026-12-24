# Viajeros con Pasaporte v1.1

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
Portada con ilustraciones realistas originales por especie (etiquetadas
«ilustración de la especie»), EXPLORAR, mapa con rutas de colores (respaldo
dibujado sin internet; tiles OpenStreetMap opcionales con atribución),
filtros Todos/Ballenas/Aves/Tortugas/Tiburones (tarjeta honesta si no hay
tiburón autorizado), buscador y orden, pasaporte individual con clave real y
apodo de la app, sello de confianza (licencia, retraso, generalización, DOI),
reproducción del viaje, gráficas calculadas, cercanía histórica a Tampico,
comparador con carrera justa km/día, resumen inteligente calculado y
etiquetado, voz, sonido opcional sin autoplay, compartir y tarjeta PNG.
Perfiles locales invitado/cuenta con PIN (huella con sal SHA-256, nunca PIN
plano), favoritos, sellos, álbum, reto diario con código familiar, viajero
del día, modo escuela/proyector, hoja imprimible, diario por fecha, ruta
gemela humano–animal, guardián de privacidad, viaje en el tiempo
sincronizado, «¿Quién pasó cerca de Tampico?» (50/100/300 km), accesibilidad
(texto grande/alto contraste), es/en, escuelas y patrocinadores con precios
propuesta por confirmar editables por el perfil dueño local, privacidad,
términos y fuentes. PWA instalable con service worker offline v1.1 y aviso
de actualización.

## Estructura
- `index.html`, `css/styles.css`, `js/app.js` — la app (sin librerías).
- `img/` — ilustraciones WebP optimizadas por especie (400/720) y portada.
- `icons/` — iconos 192/512/maskable/apple.
- `manifest.webmanifest`, `sw.js` — PWA y offline.
- `privacidad.html`, `terminos.html`, `fuentes.html` — páginas legales.
- `data/travelers.json`, `FUENTES.md` — datos y fuentes (otro agente).
- `LICENSE`, `AUTORIA.md` — derechos de Héctor Valencia.

## Publicación v1.1
- App web / iPhone: https://elthorvalencia-collab.github.io/viajeros-con-pasaporte-app/
- Descarga: https://elthorvalencia-collab.github.io/viajeros-con-pasaporte-app/descarga.html
- APK Android v1.1: https://github.com/elthorvalencia-collab/viajeros-con-pasaporte-app/releases/download/v1.1/viajeros-con-pasaporte.apk
- El workflow `.github/workflows/publicar.yml` restaura imágenes y el APK ya
  firmado desde `assets.b64.json`/`apk.b64` (la subida por conector solo
  acepta texto), despliega GitHub Pages y publica la Release v1.1.
- `scripts/build-apk.sh` recompila el APK localmente con aapt2/javac/d8 y la
  llave fija privada de Héctor (fuera del repo, rutas por variables KEYSTORE
  y KEY_PASS_FILE).
