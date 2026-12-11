/* Conexión con Firebase. Si no hay variables de entorno, la app funciona en "modo local"
   (los datos quedan en el navegador y no hay login), útil para probar sin un proyecto. */
import {initializeApp} from 'firebase/app';
import {getAuth, GoogleAuthProvider} from 'firebase/auth';
import {initializeFirestore, persistentLocalCache, persistentMultipleTabManager} from 'firebase/firestore';

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

export const MODO_LOCAL = !config.apiKey || !config.projectId;

export let auth = null, db = null, googleProvider = null;
if (!MODO_LOCAL){
  const app = initializeApp(config);
  auth = getAuth(app);
  auth.languageCode = 'es';
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({prompt: 'select_account'});
  // Caché local: la app abre rápido, funciona sin conexión y sincroniza cuando vuelve internet.
  db = initializeFirestore(app, {ignoreUndefinedProperties: true, localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})});
}
