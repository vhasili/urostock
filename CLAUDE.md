# UroStock: control del material de Urología del bloque quirúrgico (HULA)

## Qué es
Una PWA para que la supervisión y un grupo reducido de enfermeras con experiencia controlen en tiempo real el material de urología del quirófano. Cubre endourología (litiasis), RTU, enucleación, laparoscopia, suelo pélvico, CMA y andrología. Se suma a los circuitos oficiales de pedidos del SERGAS, sin sustituirlos. Hoy el control se lleva en libretas, y cuando falta la persona encargada nadie sabe qué hay.

**No hay datos de pacientes en ningún punto.** Ningún campo debe pedirlos. El texto libre de las incidencias ya bloquea los patrones típicos (NHC, números de 6 cifras o más).

## Estado actual (demo)
- `index.html`: aplicación completa en un solo archivo, sin build. JavaScript plano, sin framework. Los datos de ejemplo se generan en `seed()`.
- Persistencia: `localStorage` (clave `urostock-demo-v1`). Toda la lectura y escritura pasa por `S` (estado), `save()` y `move()`.
- `manifest.json`, `sw.js` e iconos: instalable como PWA desde GitHub Pages. El service worker cachea la app para abrirla sin conexión.
- Excel: SheetJS 0.18.5 desde cdnjs, cargado bajo demanda (`needXLSX()`). Importa catálogo y stock, y también pedidos, con emparejamiento automático de columnas por nombre (`FIELDS`, `guessMap`).

### Funciones que ya existen
- Semáforo por artículo: rojo si stock < mínimo; ámbar si está cerca del mínimo; verde en el resto. Función `lvl()`.
- Kits por procedimiento: se registra el consumo de un procedimiento entero y se corrige solo lo que cambió. Los equipos inventariables suman usos.
- Pedidos: sugeridos, en curso y recibidos, con el plazo medio de entrega calculado.
- Cajas de instrumental: estado y "lo definitorio" de cada caja.
- Equipos con número de serie: estado, usos y días en reparación.
- Lotes y caducidad con FEFO (sale primero lo que caduca antes). Avisos de caducidad a 60 días.
- Aviso de "sin movimiento en 90 días → revisar caducidad".
- Previsión: procedimientos programados → material necesario frente al stock → pedidos.
- Pantalla de relevo, con texto copiable para WhatsApp.
- Fallos y roturas: lista cerrada de tipos, lote o serie, comunicación al proveedor y a la AEMPS.
- Informes y exportación a CSV y Excel. Plantilla de carga inicial.
- Roles: `sup` (supervisión), `enf` (enfermería), `lec` (solo lectura). Función `can()`.
- Deshacer la última acción (`snap()` / `ACT.undo`).

## Siguiente paso: versión real con servidor compartido
Objetivo: que todos los usuarios vean los mismos datos al momento, con coste cero.

1. **Backend: Supabase**, plan gratuito, región UE (Frankfurt).
   - Tablas: `items`, `lots`, `equipment`, `boxes`, `kits` (líneas en jsonb), `movements` (solo inserción, nunca se edita ni se borra), `orders`, `incidents`, `profiles` (`id`, `nombre`, `rol`).
   - El stock se deriva de `movements`, o se mantiene en `items.stock` con un trigger que lo actualiza en cada movimiento. Recomendado: el trigger más una vista de verificación.
   - RLS por rol:
     - `lec`: solo `select`.
     - `enf`: `insert` en `movements`, `incidents`, y `update` del estado de `boxes` y `equipment`.
     - `sup`: todo.
   - Autenticación: correo con enlace mágico, o usuario y PIN mediante una edge function. Las altas las da supervisión.
   - Realtime activado en `items`, `orders`, `boxes` y `equipment`.
2. **Offline-first**:
   - Guardar una copia local en IndexedDB.
   - Mantener una cola de movimientos pendientes con un `id` generado en el cliente, para que reenviar no duplique nada.
   - Sincronizar al recuperar la conexión.
   - Mostrar siempre arriba "Sincronizado hace X" o "Sin conexión · N cambios pendientes".
   - Conflictos: los movimientos son aditivos, así que no hay conflicto. En los recuentos (`ajuste`) gana el más reciente y queda registrado.
3. **Evitar la pausa del plan gratuito**: una GitHub Action semanal que haga una consulta. Y otra que exporte una copia de seguridad a CSV, porque el plan gratuito no incluye backups.
4. **Mantener** la interfaz y la lógica actuales. Sustituir solo la capa de datos: `load`, `save`, `move` y las mutaciones de `ACT` pasan a una capa `db.js`.
5. Más adelante:
   - Escaneo de códigos GS1 DataMatrix y UDI con la cámara (librería zxing-js). El código trae referencia, lote y caducidad.
   - Notificaciones de bajo mínimos a supervisión, por Web Push o por un bot de Telegram.

## Convenciones
- Interfaz en español, pensada para el móvil: botones de 44 px como mínimo y sin ningún texto por debajo de 13 px.
- Sin framework ni paso de build, salvo que haga falta de verdad.
- Los valores que vienen de datos se escapan con `esc()` antes de insertarlos en HTML.
- Los códigos SERGAS de la demo son inventados.
