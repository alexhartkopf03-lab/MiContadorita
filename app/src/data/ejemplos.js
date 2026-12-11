/* Datos ficticios para probar la app en modo local (no se usan con Firebase). */
import {uid, hoy, iso, ymOf, addYM, addDays, hacerCuit} from '../lib/utils.js';
import {defaultConfig, vencMes} from '../lib/negocio.js';

function serie(total, n, variacion, tendencia, semilla){
  const w = [];
  for (let i = 0; i < n; i++) w.push(1 + variacion * Math.sin((i + 1) * 2.3 + semilla) + tendencia * (i - n / 2) / n);
  const s = w.reduce((a, b) => a + b, 0);
  return w.map(x => Math.round(total * x / s * 100) / 100);
}

export function generarEjemplos(){
  const t = hoy(); const cur = ymOf(t); const prev = addYM(cur, -1);
  const altaYM0 = addYM(cur, -12); const alta = altaYM0 + '-01';
  const diaCerca = n => ((t.getDate() - 1 + n) % 28) + 1;
  const defs = [
    {nombre: 'Martín Gómez', pref: 20, dni: 30458712, rubro: 'Desarrollo de software', actividad: 'servicios', categoria: 'D', provincia: 'Ciudad Autónoma de Buenos Aires', iibbDia: diaCerca(2), whatsapp: '11 6234-8810', email: 'martin.gomez.dev@gmail.com', honorario: 85000, notas: 'Factura a dos clientes del exterior.', total: 29312845.17, v: .07, tr: .12},
    {nombre: 'Lucía Fernández', pref: 27, dni: 35120984, rubro: 'Diseño gráfico', actividad: 'servicios', categoria: 'B', provincia: 'Buenos Aires', iibbDia: 16, whatsapp: '221 548-3301', email: 'lucia.disenio@hotmail.com', honorario: 55000, notas: 'Debe los honorarios de los dos últimos meses.', total: 13374120.86, v: .18, tr: 0},
    {nombre: 'Ernesto Ruiz', pref: 20, dni: 22874561, rubro: 'Panadería "Don Ernesto"', actividad: 'bienes', categoria: 'H', provincia: 'Santa Fe', iibbDia: 18, whatsapp: '341 612-7745', email: 'panaderiadonernesto@gmail.com', honorario: 90000, notas: 'Siempre manda la facturación tarde.', total: 65487391.62, v: .1, tr: .05, falta: true},
    {nombre: 'Carla Benítez', pref: 27, dni: 31667203, rubro: 'Almacén y kiosco', actividad: 'bienes', categoria: 'C', provincia: 'Córdoba', iibbDia: diaCerca(4), whatsapp: '351 455-9012', email: 'carla.benitez.almacen@gmail.com', honorario: 60000, notas: '', total: 18648233.09, v: .12, tr: -.04},
    {nombre: 'Sofía Herrera', pref: 27, dni: 38905514, rubro: 'Psicóloga', actividad: 'servicios', categoria: 'A', provincia: 'Mendoza', iibbDia: '', whatsapp: '261 590-2276', email: 'lic.sofiaherrera@gmail.com', honorario: 45000, notas: 'Revisar la recategorización de febrero.', total: 12891460.35, v: .06, tr: .35},
  ];
  const clientes = defs.map((d, idx) => {
    const c = {id: uid(), tipo: 'mensual', nombre: d.nombre, cuit: hacerCuit(d.pref, d.dni), rubro: d.rubro, actividad: d.actividad, categoria: d.categoria, provincia: d.provincia, iibbDia: d.iibbDia, whatsapp: d.whatsapp, email: d.email, honorario: d.honorario, notas: d.notas, alta, facturacion: {}, pagos: {}, hechos: {}};
    const montos = serie(d.total, 12, d.v, d.tr, idx * 1.7);
    for (let i = 0; i < 12; i++){ const ym = addYM(cur, -12 + i); if (!(d.falta && ym === prev)) c.facturacion[ym] = montos[i]; }
    return c;
  });
  const D = {config: defaultConfig(), clientes, trabajos: []};
  const ernesto = clientes[2], lucia = clientes[1];
  for (let ym = altaYM0; ym <= cur; ym = addYM(ym, 1))
    for (const v of vencMes(D, ym)){
      if (v.fecha >= t) continue;
      if (v.c.id === ernesto.id && v.ym === prev && v.tipo === 'mono') continue;
      v.c.hechos[v.hk] = iso(v.fecha);
    }
  for (const c of clientes){
    let k = 0;
    for (let ym = altaYM0; ym <= prev; ym = addYM(ym, 1)){
      if (c.id === lucia.id && (ym === prev || ym === addYM(prev, -1))) continue;
      const [y, m] = ym.split('-').map(Number);
      let f = new Date(y, m - 1, 3 + ((k++ + c.nombre.length) % 7)); if (f > t) f = t;
      c.pagos[ym] = {fecha: iso(f), monto: c.honorario};
    }
  }
  const fCur = new Date(t.getFullYear(), t.getMonth(), Math.min(3, t.getDate()));
  [clientes[0], clientes[4]].forEach(c => c.pagos[cur] = {fecha: iso(fCur), monto: c.honorario});
  const ev = [
    {nombre: 'Diego Morales', pref: 20, dni: 33741208, rubro: 'Electricista', whatsapp: '11 4892-5531', email: 'diegomorales.electricidad@gmail.com', notas: 'Pide cosas puntuales.'},
    {nombre: 'Valeria Ríos', pref: 27, dni: 36512947, rubro: 'Profesora de inglés', whatsapp: '223 571-0846', email: 'vale.rios.english@gmail.com', notas: ''},
  ].map(d => ({id: uid(), tipo: 'eventual', nombre: d.nombre, cuit: hacerCuit(d.pref, d.dni), rubro: d.rubro, actividad: 'servicios', categoria: 'A', provincia: 'Buenos Aires', iibbDia: '', whatsapp: d.whatsapp, email: d.email, honorario: 0, notas: d.notas, alta, facturacion: {}, pagos: {}, hechos: {}}));
  clientes.push(...ev);
  const trabajos = [];
  const tr = (c, desc, dP, monto, dT, dC) => trabajos.push({id: uid(), clienteId: c.id, desc, fecha: iso(addDays(t, -dP)), monto, terminado: dT == null ? null : iso(addDays(t, -dT)), cobrado: dC == null ? null : iso(addDays(t, -dC))});
  tr(ev[0], 'Alta de monotributo', 120, 40000, 115, 112);
  tr(ev[0], 'Inscripción en Ingresos Brutos', 20, 35000, 9, null);
  tr(ev[1], 'Certificación de ingresos', 5, 45000, null, null);
  tr(clientes[0], 'Declaración de Bienes Personales', 12, 60000, null, null);
  return {clientes, trabajos};
}
