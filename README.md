# UroStock

Control del material del bloque quirúrgico. Empieza por Urología y admite más especialidades. Tiene tres niveles de acceso:
- **Quirófano**: registra el material de cada procedimiento.
- **Almacén**: hace el recuento semanal y registra cajas y desperfectos con fotos.
- **Supervisión y jefatura**: pedidos, planificación e informes.

## Especialidades
Supervisión las añade en **Más → Especialidades**, con sus categorías y sus tipos de desperfecto. Cada una tiene su propio material, kits, cirujanos, cajas, equipos, recuentos e informes. Para empezar con una especialidad nueva, se importa su Excel de material.

- Cada dispositivo elige con qué especialidad trabaja desde la cabecera.
- El QR de quirófano de cada especialidad abre directamente la suya.
- Un artículo puede pertenecer a varias especialidades, por ejemplo un trócar. En ese caso comparte un único stock.
- Las tres contraseñas sirven para todas las especialidades.
- No hay que tocar el servidor: las reglas actuales ya cubren las especialidades.

## Probarla (modo demo)
Abre `index.html` o publícala en GitHub Pages. Las contraseñas de la demo son:
- **1111**: quirófano;
- **2222**: almacén;
- **3333**: supervisión y jefatura.

En modo demo, los datos se guardan solo en cada dispositivo.

## Publicarla en GitHub Pages
1. Sube todos los archivos de esta carpeta a un repositorio.
2. Ve a **Settings → Pages** y elige **Deploy from a branch**, rama `main`, carpeta raíz.
3. Abre la dirección en el móvil y pulsa **Añadir a pantalla de inicio**.

## Conectarla al servidor (datos compartidos y fotos)
Sigue los pasos de [`servidor/INSTRUCCIONES.md`](servidor/INSTRUCCIONES.md): Supabase gratuito, unos 10 minutos.

El código puede ser público sin riesgo: sin la contraseña de un nivel no se puede leer ni escribir nada.

La documentación técnica está en `CLAUDE.md`, pensada para seguir el desarrollo con Claude Code.
