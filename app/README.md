# Mi Contadorita (versión real)

App para una contadora que lleva clientes monotributistas: facturación y categoría, vencimientos, honorarios mensuales, trabajos eventuales, claves y resumen para imprimir.

- **Vite + React**: la interfaz.
- **Firebase**: inicio de sesión con Google y datos guardados en Firestore. Funciona sin conexión y sincroniza solo cuando vuelve internet.
- **Vercel**: donde se publica.

Las **claves de los clientes** se cifran en el navegador con la contraseña maestra (AES-GCM 256 + PBKDF2) antes de guardarse. A Firebase solo llega el texto cifrado.

---

## Puesta en marcha (una sola vez)

### 1. Crear el proyecto en Firebase
1. Entrá a <https://console.firebase.google.com> y tocá **Crear un proyecto** (por ejemplo, `mi-contadorita`). Google Analytics no hace falta.
2. **Authentication** → **Comenzar** → pestaña **Método de acceso** → **Google** → activalo, elegí el mail de asistencia y **Guardar**.
3. **Firestore Database** → **Crear base de datos**:
   - Ubicación: `southamerica-east1 (São Paulo)`, la más cercana a Argentina.
   - Modo: **producción**.
4. En Firestore, pestaña **Reglas**: reemplazá todo por el contenido de [`firestore.rules`](firestore.rules) y tocá **Publicar**. Con esas reglas, cada usuario solo puede ver sus propios datos.
5. Abrí el engranaje → **Configuración del proyecto** → **Tus apps** → ícono **Web** (`</>`).
   - Registrá la app con cualquier nombre, sin Firebase Hosting.
   - Copiá los valores del bloque `firebaseConfig` (apiKey, authDomain, projectId, storageBucket, messagingSenderId y appId).

El plan gratuito (Spark) alcanza de sobra.

### 2. Publicar en Vercel
1. Entrá a <https://vercel.com>, tocá **Add New… → Project** e importá el repositorio de GitHub `MiContadorita`.
2. En **Root Directory** elegí la carpeta **`app`**. Vercel detecta Vite solo.
3. En **Environment Variables** cargá las seis variables con los valores que copiaste de Firebase:

   | Variable | Valor de `firebaseConfig` |
   |---|---|
   | `VITE_FIREBASE_API_KEY` | apiKey |
   | `VITE_FIREBASE_AUTH_DOMAIN` | authDomain |
   | `VITE_FIREBASE_PROJECT_ID` | projectId |
   | `VITE_FIREBASE_STORAGE_BUCKET` | storageBucket |
   | `VITE_FIREBASE_MESSAGING_SENDER_ID` | messagingSenderId |
   | `VITE_FIREBASE_APP_ID` | appId |

4. Tocá **Deploy**.
5. Volvé a Firebase → **Authentication** → **Configuración** → **Dominios autorizados** → **Agregar dominio** y poné el dominio que te dio Vercel (por ejemplo, `mi-contadorita.vercel.app`). Sin este paso, el botón "Entrar con Google" no funciona en ese dominio.

Cada vez que se sube un cambio a GitHub, Vercel publica la versión nueva solo.

> Estos valores de Firebase no son secretos: viajan en el código de cualquier app web. La seguridad la dan las reglas de Firestore y el login.

---

## Para programar en tu compu

```bash
cd app
npm install
npm run dev        # http://localhost:5178
```

- **Sin `.env.local`**, la app arranca en **modo local**: sin login y con los datos guardados en el navegador. Sirve para probar. En Configuración aparece un botón para cargar clientes de ejemplo.
- **Para usar Firebase en local**, copiá `.env.example` como `.env.local` y completá los valores.

`npm run build` genera la versión final en `dist/`.

## Cómo se guardan los datos en Firestore

```
usuarios/{uid}/clientes/{id}   cliente + facturacion {ym: monto} + pagos {ym: {fecha, monto}} + hechos {"tipo|ym": fecha}
usuarios/{uid}/trabajos/{id}   trabajos eventuales {clienteId, desc, fecha, monto, terminado, cobrado}
usuarios/{uid}/ajustes/config  datos de la contadora, topes, día de recategorización, mensajes
usuarios/{uid}/ajustes/boveda  claves cifradas {salt, iter, iv, ct}
```

## Estructura

```
src/
  lib/        utils (formatos, fechas, CUIT), negocio (cálculos), boveda (cifrado), firebase
  data/       adaptadores (Firestore y local), store (estado y acciones), ejemplos
  components/ ui (íconos, modales, avisos) y comunes (vencimientos, trabajos, WhatsApp)
  pages/      Inicio, Clientes, Facturación, Vencimientos, Honorarios, Claves, Resumen, Configuración
```
