/* =====================================================================
   UroStock · Configuración del servidor
   ---------------------------------------------------------------------
   Mientras SUPABASE_URL esté vacío, la app funciona en MODO DEMO:
   los datos se guardan solo en el propio dispositivo y las contraseñas
   de demo son 1111 (quirófano), 2222 (almacén) y 3333 (supervisión).

   Para conectarla al servidor, sigue servidor/INSTRUCCIONES.md y pega
   aquí la URL del proyecto y la clave "anon public" de Supabase.
   La clave "anon" es pública por diseño: la seguridad la ponen las
   contraseñas de cada nivel y las reglas del servidor (supabase.sql).
   ===================================================================== */
const SERVER = {
  url: '',          // p. ej. 'https://abcdefgh.supabase.co'
  key: '',          // clave "anon public" del proyecto
  // Un usuario de Supabase por nivel. La contraseña de cada uno es la
  // contraseña de ese nivel. Deben coincidir con los de supabase.sql.
  emails: {
    qx:  'quirofano@urostock.app',
    alm: 'almacen@urostock.app',
    adm: 'supervision@urostock.app'
  }
};
