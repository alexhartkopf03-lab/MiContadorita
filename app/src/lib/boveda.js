/* Claves de los clientes, cifradas en el navegador con una contraseña maestra.
   La llave sale de la contraseña con PBKDF2-SHA256 y los datos se cifran con AES-GCM 256.
   A Firebase solo llega el texto cifrado: ni Google ni nadie con acceso a la base puede leerlas. */
import {uid} from './utils.js';

export const BOV_MINUTOS = 10;
const ITER = 310000;
const te = new TextEncoder(), td = new TextDecoder();
const b64 = buf => { let s = ''; new Uint8Array(buf).forEach(b => s += String.fromCharCode(b)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const cryptoOk = () => !!(globalThis.crypto && crypto.subtle);

async function derivarLlave(pass, salt, iter){
  const base = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}
async function cifrar(key, obj){
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, te.encode(JSON.stringify(obj)));
  return {iv: b64(iv), ct: b64(ct)};
}
async function descifrar(key, b){
  const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(b.iv)}, key, unb64(b.ct));
  return JSON.parse(td.decode(pt));
}

/** Crea una bóveda nueva. Devuelve {doc, key}: doc es lo que se guarda, key queda en memoria. */
export async function crearBoveda(pass, data = {}){
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await derivarLlave(pass, salt, ITER);
  return {key, doc: {v: 1, salt: b64(salt), iter: ITER, ...(await cifrar(key, data))}};
}
/** Abre la bóveda. Devuelve {key, data} o null si la contraseña no es correcta. */
export async function abrirBoveda(doc, pass){
  const key = await derivarLlave(pass, unb64(doc.salt), doc.iter);
  try { return {key, data: await descifrar(key, doc)}; } catch { return null; }
}
/** Vuelve a cifrar los datos con la misma llave y la misma sal. */
export async function recifrar(doc, key, data){
  return {v: 1, salt: doc.salt, iter: doc.iter, ...(await cifrar(key, data))};
}
/** Limpia clientes borrados y convierte el formato viejo ([{clave, fecha}]) al de varias claves. */
export function sanearDatos(data, idsClientes){
  let cambio = false;
  for (const id of Object.keys(data)){
    if (!idsClientes.has(id)){ delete data[id]; cambio = true; continue; }
    const v = data[id];
    if (Array.isArray(v) && v.length && v[0] && 'clave' in v[0]){ data[id] = [{id: uid(), detalle: 'Clave fiscal ARCA', usuario: '', historial: v.slice(0, 2)}]; cambio = true; }
    else if (!Array.isArray(v)){ data[id] = []; cambio = true; }
  }
  return cambio;
}
export const DETALLES_SUGERIDOS = ['Clave fiscal ARCA', 'Rentas / Ingresos Brutos', 'Municipalidad', 'Mail', 'Banco', 'Obra social', 'Sistema de facturación', 'Mercado Pago'];
