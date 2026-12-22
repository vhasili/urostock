# UroStock: material del bloque quirúrgico (HULA). Empieza por Urología y admite más especialidades

## Qué es
UroStock es una PWA de código abierto para controlar el material de urología del quirófano: endourología/litiasis, percutánea, RTU, enucleación, laparoscopia, suelo pélvico, CMA y andrología. También lleva las cajas de instrumental, los equipos, los pedidos y los desperfectos.

No sustituye ningún circuito oficial del SERGAS: se añade a ellos. Hoy el control se hace con libretas y falla cuando falta la persona encargada.

**Sin datos de pacientes en ningún punto.** Los campos de texto bloquean NHC, DNI y números de 6 cifras o más (`PATIENT_RX` en `sheets.js`).

## Niveles de acceso
Hay tres contraseñas, una por nivel. Las comprueba el servidor. Además, cada persona escribe su nombre, que queda registrado en todo lo que hace (`who()`).

| Nivel | Código | Puede |
|---|---|---|
| 1 · Quirófano | `qx` | Solo registrar procedimientos. Entra por QR (`#quirofano`). No ve existencias ni pedidos. |
| 2 · Almacén | `alm` | Recuento semanal (a ciegas), entradas, cajas e instrumental, equipos, desperfectos con fotos y llegada de pedidos. |
| 3 · Supervisión y jefatura | `adm` | Todo: pedidos, previsión, informes, kits por urólogo, catálogo, importación y configuración. |

- **En la app**, los permisos se aplican con `can()`, `TABS` y `VIEW_OK` en `core.js`.
- **En el servidor**, las reglas RLS de `servidor/supabase.sql` deciden qué puede leer y escribir cada nivel. Esa es la seguridad real.

## Especialidades
- `S.esps` (`id`, `n`, `inc` = tipos de desperfecto) y `S.cats` (`id`, `n`, `c`, `esp`, `otr`) son documentos `one` (solo supervisión los escribe). `migrate()` en `core.js` crea Urología con `CATS` si faltan (datos y copias anteriores).
- La especialidad en uso es del dispositivo: `DEV.esp`, leída con `espId()`. No se sincroniza. El QR de quirófano lleva `#quirofano/<especialidad>` cuando hay más de una.
- Artículos, equipos y kits pertenecen a las especialidades de sus categorías (`inEsp()`). Un artículo con categorías de dos especialidades es **compartido**: un único stock.
- Cajas, cirujanos, registros, desperfectos y recuentos llevan `e`. Si falta, son de la primera especialidad (`eOf()`). Los movimientos no llevan `e`: se atribuyen por su registro (`regEsp()`) o, si no tienen, por el artículo.
- Las pantallas usan los filtros `IT() EQ() BX() ORD() REGS() MOV() DEFS() CNTS()`, y `activeKits()`/`activeSurgeons()` ya filtran por especialidad. `S.*` directo solo para buscar por id, escribir o recorrer todo.
- Las contraseñas de los tres niveles valen para todas las especialidades. Para separar permisos por especialidad haría falta un usuario de Supabase por nivel y especialidad, y RLS que mire `e`/categorías.
- En Urología los textos dicen «urólogo»; en las demás, «cirujano» (`SGW()`).

## Estructura
- `index.html`: interfaz y estilos.
- `js/config.js`: URL y clave anon de Supabase. Vacío = modo demo, con contraseñas 1111/2222/3333.
- `js/data.js`: catálogo inicial con los **códigos SERGAS transcritos del libro de Urología**. Los artículos con `note` tienen dudas de transcripción que hay que confirmar. También están aquí los equipos, las cajas con sus instrumentos, los urólogos, los kits y el generador de datos de ejemplo.
- `js/core.js`: estado, existencias calculadas, alertas, fotos y sincronización con Supabase (cola de envío sin conexión y tiempo real).
- `js/views.js`: pantallas.
- `js/sheets.js`: ventanas y formularios.
- `js/main.js`: acciones, navegación, inicio de sesión, importación y exportación (Excel/CSV), QR.
- `servidor/`: `supabase.sql` e `INSTRUCCIONES.md`, con los pasos para conectar el servidor.

## Decisiones de diseño
- **Las existencias se calculan, no se guardan.** El stock es el último recuento (`ajuste`, con valor absoluto `v`) más los movimientos posteriores. Así, dos dispositivos registrando a la vez no se pisan. La tabla `moves` es solo de inserción.
- **Deshacer** no borra nada: crea movimientos de anulación y marca el registro con `del`.
- **Datos en el servidor:**
  - Tabla `docs`: un registro por artículo, caja, kit, pedido, etc., con clave `(kind, id)`.
  - Tabla `moves`: los movimientos.
  - Almacenamiento `fotos`: las fotos de desperfectos, comprimidas a JPEG de unos 1000 px.
- **Sincronización:** `queueChanges()` compara cada documento con la última versión enviada (`LAST`) y encola los cambios. `flush()` los sube cuando hay conexión. Si el servidor rechaza un documento por permisos (código 42501), se descarta sin bloquear la cola.
- **Kits:** cada procedimiento tiene una versión estándar y versiones por urólogo (`sg`). Cada línea guarda la etiqueta, las opciones (la primera es la habitual), la cantidad por defecto `q` y el máximo habitual `mx`. Si se registra algo por encima de `mx`, o material que no está en el kit, se pide confirmación y queda marcado como fuera de lo habitual.
- **Usos:** los de cajas e instrumentos salen de los registros que indican la caja usada, más unos usos previos estimados (`u0`) desde la fecha de alta. Los de equipos salen de las líneas de los registros, más los usos previos.
- **Pedidos:** se guarda la fecha de petición y la de llegada. Se avisa cuando un pedido supera `cfg.late` días, y hay estadística de plazos por distribuidor.
- **Recuento semanal:** se avisa cuando pasan más de `cfg.count` días. Las diferencias del recuento quedan registradas en `counts`.

## Pendiente o ideas
- Confirmar con el libro los 13 códigos marcados con `note`.
- Cargar el catálogo real de laparoscopia, mallas, CMA y andrología, que hoy no tienen código.
- Escanear códigos GS1 DataMatrix/UDI con la cámara (zxing-js) para rellenar referencia, lote y caducidad.
- Notificaciones push a supervisión para bajo mínimos y pedidos retrasados.
- Copia de seguridad automática semanal mediante una GitHub Action, porque el plan gratuito de Supabase no la incluye.

## Convenciones
- Interfaz en español y pensada para el móvil: botones de 44 px como mínimo y ningún texto por debajo de 13 px.
- JavaScript plano, sin build, en scripts clásicos que comparten el ámbito global.
- Escapar con `esc()` todo valor que venga de datos.
- La sociedad científica se llama **SGU** (Sociedad Gallega de Urología).
