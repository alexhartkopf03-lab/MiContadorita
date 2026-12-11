/* Utilidades generales: formatos argentinos, fechas y CUIT */

export const CATS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];
// Tabla oficial de ARCA vigente desde el 1/08/2026 (ingresos brutos anuales, iguales para servicios y venta de bienes).
// Fuente: https://www.arca.gob.ar/monotributo/categorias.asp — se actualiza dos veces por año.
export const TOPES_VIGENTES = {A:12009410.45, B:17595182.74, C:24670494.31, D:30628651.43, E:36028231.33, F:45151659.41, G:53995798.87, H:81924660.37, I:91699761.90, J:105012519.20, K:126610838.75};
export const TOPES_VIGENCIA = '1° de agosto de 2026';
export const PROVINCIAS = ['Ciudad Autónoma de Buenos Aires', 'Buenos Aires', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const DIAS_CORTO = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export const pad = n => String(n).padStart(2, '0');
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

const fmtARSi = new Intl.NumberFormat('es-AR', {style: 'currency', currency: 'ARS', minimumFractionDigits: 2, maximumFractionDigits: 2});
const fmtNumi = new Intl.NumberFormat('es-AR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
export const fmtARS = n => fmtARSi.format(Number(n) || 0).replace(/ /g, ' ');
export const fmtNum = n => (n === undefined || n === null || n === '') ? '' : fmtNumi.format(n);
export function parseMonto(v){
  if (typeof v === 'number') return v;
  let s = String(v ?? '').trim().replace(/[^\d,.\-]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
  return parseFloat(s);
}

export const hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const ymOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const addYM = (ym, n) => { const [y, m] = ym.split('-').map(Number); return ymOf(new Date(y, m - 1 + n, 1)); };
export const ymLabel = ym => { const [y, m] = ym.split('-').map(Number); return `${MESES[m - 1]} ${y}`; };
export const mesNombre = ym => MESES[+ym.split('-')[1] - 1];
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const fmtFecha = s => { if (!s) return ''; const d = typeof s === 'string' ? parseISO(s) : s; return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const fechaLarga = d => `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
export const sameDay = (a, b) => a.getTime() === b.getTime();
export function habil(d){ const x = new Date(d); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() + 1); return x; }
export function relDia(d){
  const diff = Math.round((d - hoy()) / 86400000);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  if (diff === -1) return 'Ayer';
  if (diff < 0) return `Hace ${-diff} días`;
  return `En ${diff} días`;
}
export const normal = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const primerNombre = n => String(n || '').trim().split(/\s+/)[0] || '';
export const listaMeses = arr => { const n = arr.map(mesNombre); return n.length <= 1 ? n.join('') : n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1]; };
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/* CUIT */
export function cuitDV(base10){ const w = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]; let s = 0; for (let i = 0; i < 10; i++) s += +base10[i] * w[i]; let r = 11 - (s % 11); if (r === 11) r = 0; return r; }
export const fmtCuit = d => { d = String(d).replace(/\D/g, ''); if (d.length <= 2) return d; if (d.length <= 10) return `${d.slice(0, 2)}-${d.slice(2)}`; return `${d.slice(0, 2)}-${d.slice(2, 10)}-${d.slice(10, 11)}`; };
export function validarCuit(c){
  const d = String(c || '').replace(/\D/g, '');
  if (!d) return 'Ingresá el CUIT.';
  if (d.length !== 11) return 'El CUIT tiene que tener 11 números.';
  if (!['20', '23', '24', '25', '26', '27', '30', '33', '34'].includes(d.slice(0, 2))) return 'Los dos primeros números no corresponden a un CUIT válido (20, 23, 24, 27, 30, 33…).';
  const r = cuitDV(d.slice(0, 10));
  if (r === 10 || r !== +d[10]) return 'El dígito verificador no coincide. Revisá que esté bien escrito.';
  return '';
}
export function hacerCuit(pref, dni){ for (;; dni++){ const b = String(pref) + String(dni).padStart(8, '0'); const r = cuitDV(b); if (r < 10) return fmtCuit(b + r); } }

/* WhatsApp */
export function telWa(t){
  let d = String(t || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('54')){ d = d.slice(2); if (d.startsWith('9')) d = d.slice(1); }
  if (d.startsWith('0')) d = d.slice(1);
  return '549' + d;
}
export const llenar = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (m, k) => vars[k] !== undefined ? vars[k] : m);

const HUES = [168, 222, 262, 200, 28, 336, 140, 8, 288, 190, 46];
export function hueDe(txt){ let h = 0; for (const ch of String(txt || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return HUES[h % HUES.length]; }
export const iniciales = n => String(n || '?').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
