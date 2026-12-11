/* Lógica de negocio. Todas las funciones reciben D = {config, clientes, trabajos}.
   Cada cliente trae adentro su facturación {ym: monto}, sus pagos {ym: {fecha, monto}}
   y los vencimientos hechos {'tipo|ym': fecha}. */
import {CATS, TOPES_VIGENTES, TOPES_VIGENCIA, hoy, iso, parseISO, ymOf, addYM, ymLabel, addDays, habil, sameDay} from './utils.js';

export function defaultConfig(){
  return {
    contadora: {nombre: '', matricula: '', telefono: '', email: ''},
    topes: CATS.map(c => ({cat: c, tope: TOPES_VIGENTES[c]})),
    topesVigencia: TOPES_VIGENCIA,
    diaRecat: 5,
    plantillas: {
      honorario: 'Hola {nombre}, te recuerdo el honorario de {mes} por {monto}. ¡Gracias!',
      documentacion: 'Hola {nombre}, ¿me pasás lo que facturaste en {mes}? ¡Gracias!',
    },
  };
}
export function normalizarConfig(c){
  const d = defaultConfig(); c = c || {};
  const out = {...d, ...c};
  out.contadora = {...d.contadora, ...(c.contadora || {})};
  out.plantillas = {...d.plantillas, ...(c.plantillas || {})};
  if (!Array.isArray(out.topes) || out.topes.length !== CATS.length) out.topes = d.topes;
  return out;
}
export function normalizarCliente(c){
  return {tipo: 'mensual', facturacion: {}, pagos: {}, hechos: {}, ...c, tipo: c.tipo === 'eventual' ? 'eventual' : 'mensual'};
}

export const esEventual = c => c.tipo === 'eventual';
export const ordenar = arr => [...arr].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
export const mensuales = D => ordenar(D.clientes.filter(c => !esEventual(c)));
export const getCliente = (D, id) => D.clientes.find(c => c.id === id);
export const altaYM = c => (c.alta || '2000-01-01').slice(0, 7);
export const topeDe = (D, cat) => (D.config.topes.find(t => t.cat === cat) || {}).tope || 0;
export const facturado = (c, ym) => (c.facturacion || {})[ym];
const cargado = v => v !== undefined && v !== null && v !== '';

/* ---------- Categoría y recategorización ---------- */
export function ultimos12(c){
  const cur = ymOf(hoy()); let total = 0, cargados = 0; const meses = [];
  for (let i = 12; i >= 1; i--){
    const ym = addYM(cur, -i); const v = facturado(c, ym);
    meses.push({ym, v});
    if (cargado(v)){ total += Number(v); cargados++; }
  }
  return {total, cargados, meses, desde: meses[0].ym, hasta: meses[11].ym};
}
// Próxima recategorización (5 de febrero / 5 de agosto) y el período de 12 meses que evalúa ARCA:
// febrero → enero a diciembre del año anterior; agosto → julio del año anterior a junio.
export function periodoRecat(D){
  const t = hoy(); const y = t.getFullYear(); const m = t.getMonth();
  const dia = +D.config.diaRecat || 5; const d = t.getDate();
  let recYM;
  if (m < 1 || (m === 1 && d <= dia)) recYM = `${y}-02`;
  else if (m < 7 || (m === 7 && d <= dia)) recYM = `${y}-08`;
  else recYM = `${y + 1}-02`;
  const hasta = addYM(recYM, -2), desde = addYM(hasta, -11);
  return {recYM, desde, hasta, label: ymLabel(recYM)};
}
export const proximaRecat = D => periodoRecat(D).label;
export function analizarRecat(D, c){
  const p = periodoRecat(D); const cur = ymOf(hoy());
  let total = 0, cargados = 0, abiertos = 0;
  for (let ym = p.desde; ym <= p.hasta; ym = addYM(ym, 1)){
    const v = facturado(c, ym);
    if (cargado(v)){ total += Number(v); cargados++; }
    else if (ym >= cur) abiertos++;
  }
  const sug = D.config.topes.find(t => total <= t.tope); const sugerida = sug ? sug.cat : null;
  const iAct = CATS.indexOf(c.categoria), iSug = sugerida ? CATS.indexOf(sugerida) : 99;
  const estado = !sugerida ? 'exclusion' : iSug > iAct ? 'sube' : iSug < iAct ? 'baja' : 'mantiene';
  return {...p, total, cargados, abiertos, sinCargar: 12 - cargados - abiertos, sugerida, estado};
}
export function analizar(D, c){
  const u = ultimos12(c);
  const tope = topeDe(D, c.categoria);
  const pct = tope ? u.total / tope * 100 : 0;
  const sug = D.config.topes.find(t => u.total <= t.tope);
  const sugerida = sug ? sug.cat : null;
  const iAct = CATS.indexOf(c.categoria), iSug = sugerida ? CATS.indexOf(sugerida) : 99;
  let estado = 'ok';
  if (!sugerida) estado = 'exclusion';
  else if (iSug > iAct) estado = 'sube';
  else if (pct >= 95) estado = 'critico';
  else if (pct >= 80) estado = 'atento';
  else if (iSug < iAct) estado = 'baja';
  const nivel = pct >= 95 ? 'bad' : pct >= 80 ? 'warn' : 'ok';
  return {...u, tope, pct, sugerida, estado, nivel, margen: Math.max(0, tope - u.total), faltan: 12 - u.cargados};
}
export const ESTADOS = {
  ok: {badge: 'ok', txt: 'En regla'}, atento: {badge: 'warn', txt: 'Cerca del tope'}, critico: {badge: 'bad', txt: 'Muy cerca del tope'},
  sube: {badge: 'bad', txt: 'Debe recategorizarse'}, baja: {badge: 'info', txt: 'Puede bajar de categoría'}, exclusion: {badge: 'bad', txt: 'Riesgo de exclusión'},
};

/* ---------- Vencimientos ---------- */
export const TIPOS = {
  mono: {label: 'Pago del monotributo', short: 'Monotributo', cls: 't-mono'},
  iibb: {label: 'Ingresos Brutos', short: 'IIBB', cls: 't-iibb'},
  recat: {label: 'Recategorización semestral', short: 'Recategorización', cls: 't-recat'},
};
/* Ingresos Brutos: bimestral (por defecto) o mensual. En la bimestral se paga el bimestre anterior:
   ene-feb vence en marzo, mar-abr en mayo, may-jun en julio, jul-ago en septiembre, sep-oct en noviembre y nov-dic en enero. */
export const IIBB_FRECUENCIAS = [
  ['bimestral', 'Bimestral (vence en enero, marzo, mayo, julio, septiembre y noviembre)'],
  ['mensual', 'Mensual (vence todos los meses)'],
];
export const iibbFrecuencia = c => c.iibbFrecuencia === 'mensual' ? 'mensual' : 'bimestral';
export function iibbTexto(c){
  if (iibbFrecuencia(c) === 'mensual') return `Mensual: vence el día ${c.iibbDia} de cada mes`;
  return `Bimestral: vence el día ${c.iibbDia} de enero, marzo, mayo, julio, septiembre y noviembre`;
}
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
// Devuelve el bimestre que se paga en ese mes (m: 0 = enero), '' si es mensual, o null si ese mes no vence.
function bimestreIIBB(c, m){
  if (iibbFrecuencia(c) === 'mensual') return '';
  if (m % 2 === 1) return null;
  return `bimestre ${MESES_CORTOS[(m + 10) % 12]}-${MESES_CORTOS[(m + 11) % 12]}`;
}
export function vencMes(D, ym){
  const [y, m] = ym.split('-').map(Number); const dim = new Date(y, m, 0).getDate(); const out = [];
  for (const c of D.clientes){
    if (esEventual(c) || ym < altaYM(c)) continue;
    const add = (tipo, dia, detalle = '') => {
      const orig = new Date(y, m - 1, Math.min(Math.max(1, dia), dim));
      const f = habil(orig); const hk = `${tipo}|${ym}`;
      out.push({key: `${c.id}|${hk}`, hk, tipo, c, ym, detalle, fecha: f, orig, movido: !sameDay(f, orig), hecho: (c.hechos || {})[hk] || null});
    };
    add('mono', 20);
    if (c.iibbDia){ const bim = bimestreIIBB(c, m - 1); if (bim !== null) add('iibb', +c.iibbDia, bim); }
    if (m === 2 || m === 8) add('recat', +D.config.diaRecat || 5);
  }
  return out;
}
export function vencRango(D, desde, hasta){
  const out = []; const end = ymOf(hasta);
  for (let ym = addYM(ymOf(desde), -1); ym <= end; ym = addYM(ym, 1))
    out.push(...vencMes(D, ym).filter(v => v.fecha >= desde && v.fecha <= hasta));
  return out.sort((a, b) => a.fecha - b.fecha || a.c.nombre.localeCompare(b.c.nombre, 'es'));
}
export const vencidos = D => { const t = hoy(); return vencRango(D, addDays(t, -180), addDays(t, -1)).filter(v => !v.hecho); };
export function porCliente(list){
  const m = new Map();
  for (const v of list){ if (!m.has(v.c.id)) m.set(v.c.id, {c: v.c, items: []}); m.get(v.c.id).items.push(v); }
  return [...m.values()].sort((a, b) => a.c.nombre.localeCompare(b.c.nombre, 'es'));
}

/* ---------- Honorarios mensuales ---------- */
export const pagoDe = (c, ym) => (c.pagos || {})[ym];
export const activoEn = (c, ym) => !esEventual(c) && altaYM(c) <= ym && Number(c.honorario) > 0;
export function deudaCliente(c){
  const cur = ymOf(hoy()); const prev = addYM(cur, -1); const meses = [];
  let ym = altaYM(c); if (ym < addYM(cur, -12)) ym = addYM(cur, -12);
  for (; ym <= prev; ym = addYM(ym, 1)) if (activoEn(c, ym) && !pagoDe(c, ym)) meses.push(ym);
  return meses;
}
export function resumenHonorarios(D, ym){
  let cobrado = 0, pendiente = 0; const pagaron = [], faltan = [];
  for (const c of mensuales(D)){
    const p = pagoDe(c, ym);
    if (p){ cobrado += Number(p.monto) || 0; pagaron.push(c); }
    else if (activoEn(c, ym)){ pendiente += Number(c.honorario) || 0; faltan.push(c); }
  }
  const trab = trabajosCobradosEn(D, ym); const cobradoTrab = sumaMontos(trab);
  return {cobrado: cobrado + cobradoTrab, cobradoAbonos: cobrado, cobradoTrab, nTrab: trab.length, pendiente, pagaron, faltan};
}

/* ---------- Trabajos eventuales ---------- */
export const TRABAJOS_SUGERIDOS = ['Alta de monotributo', 'Baja de monotributo', 'Recategorización', 'Inscripción en Ingresos Brutos', 'Declaración de Ganancias', 'Declaración de Bienes Personales', 'Certificación de ingresos', 'Plan de pagos en ARCA', 'Consulta / asesoramiento'];
export const trabajosDe = (D, id) => D.trabajos.filter(t => t.clienteId === id).sort((a, b) => b.fecha.localeCompare(a.fecha));
export const estadoTrabajo = t => t.cobrado ? 'cobrado' : t.terminado ? 'acobrar' : 'curso';
export const trabajosAbiertos = D => D.trabajos.filter(t => !t.cobrado && getCliente(D, t.clienteId)).sort((a, b) => a.fecha.localeCompare(b.fecha));
export const trabajosCobradosEn = (D, ym) => D.trabajos.filter(t => t.cobrado && t.cobrado.slice(0, 7) === ym && getCliente(D, t.clienteId));
export const sumaMontos = arr => arr.reduce((n, t) => n + (Number(t.monto) || 0), 0);

/* ---------- Alertas ---------- */
export function calcAlertas(D){
  const out = []; const prev = addYM(ymOf(hoy()), -1);
  for (const t of trabajosAbiertos(D).filter(t => t.terminado)){
    const c = getCliente(D, t.clienteId); const dias = Math.round((hoy() - parseISO(t.terminado)) / 864e5);
    out.push({n: dias > 30 ? 1 : 3, nivel: dias > 30 ? 'bad' : 'warn', ic: 'cash', tipo: 'trabajo', c, t});
  }
  for (const c of mensuales(D)){
    const a = analizar(D, c);
    if (a.estado === 'exclusion') out.push({n: 0, nivel: 'bad', ic: 'alert', tipo: 'exclusion', c, a});
    else if (a.estado === 'sube') out.push({n: 1, nivel: 'bad', ic: 'alert', tipo: 'sube', c, a});
    else if (a.pct >= 80) out.push({n: a.pct >= 95 ? 1 : 2, nivel: a.nivel, ic: 'chart', tipo: 'tope', c, a});
    else if (a.estado === 'baja') out.push({n: 4, nivel: 'info', ic: 'info', tipo: 'baja', c, a});
    if (altaYM(c) <= prev && facturado(c, prev) === undefined) out.push({n: 3, nivel: 'warn', ic: 'file', tipo: 'falta', c, ym: prev});
    const d = deudaCliente(c);
    if (d.length) out.push({n: d.length > 1 ? 1 : 2, nivel: d.length > 1 ? 'bad' : 'warn', ic: 'cash', tipo: 'deuda', c, d});
  }
  return out.sort((a, b) => a.n - b.n);
}

export const hoyIso = () => iso(hoy());
