# Conectar UroStock a un servidor gratuito (Supabase)

Se tarda unos 10 minutos. Al terminar, todos los móviles ven los mismos datos al momento. Las fotos quedan guardadas en el servidor, y cada nivel entra con su propia contraseña.

## 1. Crear el proyecto
1. Entra en <https://supabase.com> y crea una cuenta. Para que no dependa de una persona, mejor una cuenta del servicio.
2. Pulsa **New project**:
   - **Name**: `urostock`.
   - **Database password**: una contraseña larga. Guárdala, aunque la app no la usa.
   - **Region**: *Central EU (Frankfurt)*, para que los datos queden en la UE.
3. Espera a que el proyecto esté listo. Tarda 1 o 2 minutos.

## 2. Crear las tablas y las reglas de acceso
1. En el menú de la izquierda, abre **SQL Editor** y pulsa **New query**.
2. Pega todo el contenido de `servidor/supabase.sql`.
3. Pulsa **Run**. Debe aparecer *Success*.

## 3. Crear las tres contraseñas (una por nivel)
1. Ve a **Authentication → Users → Add user → Create new user**.
2. Crea estos tres usuarios. Marca **Auto Confirm User** en cada uno:

| Nivel | Correo (tal cual) | Contraseña |
|---|---|---|
| 1 · Quirófano | `quirofano@urostock.app` | la que daréis a las enfermeras de quirófano |
| 2 · Almacén | `almacen@urostock.app` | la del recuento semanal |
| 3 · Supervisión y jefatura | `supervision@urostock.app` | solo supervisores y jefatura |

   Los correos no tienen que existir de verdad: solo identifican el nivel.
3. Ve a **Authentication → Sign In / Providers → Email** y **desactiva "Allow new users to sign up"**. Así nadie puede crearse una cuenta por su cuenta.

Para cambiar una contraseña más adelante, ve a **Authentication → Users**, elige el usuario y usa **Reset password** o **Update password**. Quien tuviera la anterior tendrá que volver a entrar.

## 4. Conectar la app
1. Ve a **Project Settings → API** (o **Data API**). Copia:
   - la **Project URL**;
   - la clave **anon public**.
2. Abre `js/config.js` y pega los dos valores:
   ```js
   url: 'https://xxxxxxxx.supabase.co',
   key: 'eyJhbGciOi...',
   ```
3. Sube los cambios a GitHub. GitHub Pages actualiza la web en un minuto.

> La clave *anon public* puede estar en el código público: está pensada para eso. La seguridad la ponen las tres contraseñas y las reglas del paso 2. Sin contraseña no se lee ni se escribe nada, y cada nivel solo puede hacer lo suyo. Lo que **nunca** debe ir en el código es la clave *service_role*.

## 5. Primer arranque
1. Entra en la app con la contraseña de **supervisión**.
2. Ve a **Más → Accesos y datos → Cargar el catálogo inicial**. Se suben los códigos del libro, los kits por urólogo, las cajas y los equipos. Todo el stock queda **sin contar**.
3. El primer **recuento** (nivel almacén) pone las existencias reales.
4. Imprime el **QR del quirófano** desde *Accesos y datos* y pégalo en el quirófano.

## Límites del plan gratuito (a tener en cuenta)
- **500 MB de base de datos y 1 GB de archivos.** Con fotos comprimidas (unos 100 KB cada una) caben miles.
- **Pausa por inactividad.** Si el proyecto pasa una semana sin uso, se pausa y hay que reactivarlo desde el panel. Con uso diario no ocurre.
- **Copias de seguridad.** El plan gratuito no hace copias automáticas. Haz una de vez en cuando desde la app (**Accesos y datos → Copia de seguridad**), o activa el plan de pago si el hospital lo asume.
- **Ningún dato de pacientes.** La app no los pide, y bloquea números de historia en los campos de texto.
