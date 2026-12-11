import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useData} from '../data/store.jsx';
import {Icon, Avatar, Empty, useUI} from '../components/ui.jsx';
import {FilaTrabajo, useWhatsApp, usePago, useTrabajo} from '../components/comunes.jsx';
import {fmtARS, fmtFecha, hoy, ymOf, addYM, ymLabel, mesNombre, listaMeses, plural} from '../lib/utils.js';
import {mensuales, resumenHonorarios, activoEn, pagoDe, deudaCliente, trabajosAbiertos, trabajosCobradosEn, sumaMontos} from '../lib/negocio.js';

let ymGuardado = null;

export default function Honorarios(){
  const {D, setPago} = useData(); const {confirmar, toast} = useUI();
  const wa = useWhatsApp(); const pagar = usePago(); const trabajo = useTrabajo();
  const cur = ymOf(hoy());
  const [ym, setYm0] = useState(ymGuardado || cur); const setYm = v => { ymGuardado = v; setYm0(v); };
  const h = resumenHonorarios(D, ym);
  const filas = mensuales(D).filter(c => activoEn(c, ym) || pagoDe(c, ym));
  const deudas = mensuales(D).map(c => ({c, d: deudaCliente(c)})).filter(x => x.d.length);
  const abiertos = trabajosAbiertos(D); const cobradosMes = trabajosCobradosEn(D, ym).sort((a, b) => b.cobrado.localeCompare(a.cobrado));
  const aCobrar = sumaMontos(abiertos.filter(t => t.terminado));
  const n = h.pagaron.length + h.faltan.length;
  const deshacer = async c => {
    if (!await confirmar(<>¿Querés marcar el honorario de {mesNombre(ym)} de <b>{c.nombre}</b> como no pagado?</>, {ok: 'Sí, deshacer', titulo: 'Deshacer pago'})) return;
    setPago(c.id, ym, undefined); toast('Pago deshecho', 'undo');
  };
  return <>
    <div className="page-head"><div><h1>Honorarios</h1><p>Los abonos mensuales, mes por mes, y los trabajos eventuales.</p></div>
      <div className="cal-nav"><button className="btn icon" onClick={() => setYm(addYM(ym, -1))} aria-label="Mes anterior"><Icon n="left" /></button><h2>{ymLabel(ym)}</h2><button className="btn icon" onClick={() => setYm(addYM(ym, 1))} aria-label="Mes siguiente" disabled={ym >= addYM(cur, 1)}><Icon n="right" /></button></div></div>
    <div className="grid g3">
      <div className="card kpi ok"><div className="kpi-label"><Icon n="cash" sm /> Cobrado</div><div className="kpi-value">{fmtARS(h.cobrado)}</div><div className="kpi-sub">{plural(h.pagaron.length, 'abono', 'abonos')}{h.nTrab ? ` + ${plural(h.nTrab, 'trabajo', 'trabajos')} (${fmtARS(h.cobradoTrab)})` : ''}</div></div>
      <div className={`card kpi ${h.pendiente ? (ym < cur ? 'bad' : 'warn') : ''}`}><div className="kpi-label"><Icon n="clock" sm /> {ym < cur ? 'Impago' : 'Pendiente'}</div><div className="kpi-value">{fmtARS(h.pendiente)}</div><div className="kpi-sub">{plural(h.faltan.length, 'cliente', 'clientes')} sin pagar</div></div>
      <div className="card kpi"><div className="kpi-label"><Icon n="users" sm /> Avance del mes</div><div className="kpi-value">{n ? Math.round(h.pagaron.length / n * 100) : 0}%</div><div className="bar thin mt8"><span style={{width: `${n ? h.pagaron.length / n * 100 : 0}%`}} /></div></div>
    </div>
    <div className="mt20">{filas.length ? <div className="table-card"><table className="tabla"><thead><tr><th>Cliente</th><th className="r">Honorario</th><th>Estado</th><th className="r">Acciones</th></tr></thead><tbody>
      {filas.map(c => { const p = pagoDe(c, ym); return <tr key={c.id}>
        <td className="td-main"><div className="who"><Avatar c={c} /><div><Link className="cli-name" to={`/clientes/${c.id}`} style={{color: 'var(--text)'}}>{c.nombre}</Link><div className="cli-sub">{c.whatsapp || 'Sin WhatsApp'}</div></div></div></td>
        <td data-label="Honorario" className="r num">{fmtARS(p ? p.monto : c.honorario)}</td>
        <td data-label="Estado">{p ? <span className="badge ok"><Icon n="check" sm /> Pagado el {fmtFecha(p.fecha)}</span> : ym < cur ? <span className="badge bad">Impago</span> : <span className="badge warn">Pendiente</span>}</td>
        <td className="td-actions"><div className="row">
          {p ? <button className="btn sm ghost" onClick={() => deshacer(c)}><Icon n="undo" sm /> Deshacer</button>
            : <><button className="btn sm wa" onClick={() => wa(c, 'honorario', {mes: mesNombre(ym), monto: fmtARS(c.honorario)})}><Icon n="wa" sm /> Recordar</button><button className="btn sm primary" onClick={() => pagar(c, ym)}><Icon n="check" sm /> Marcar pagado</button></>}
          <button className="btn sm wa" onClick={() => wa(c, 'documentacion', {mes: mesNombre(addYM(ym, -1))})} title={`Pedir lo facturado en ${mesNombre(addYM(ym, -1))}`}><Icon n="file" sm /> Pedir facturación</button>
        </div></td></tr>; })}
    </tbody></table></div> : <div className="card"><Empty ic="wallet">No hay clientes con honorarios en este mes.</Empty></div>}</div>
    {deudas.length > 0 && <div className="card mt20"><div className="card-head"><h2>Deudas de meses anteriores</h2><span className="badge bad">{fmtARS(deudas.reduce((s, x) => s + x.d.length * Number(x.c.honorario || 0), 0))}</span></div><div className="card-body">
      {deudas.map(x => <div className="alerta" key={x.c.id}><div className="alerta-ic bad"><Icon n="cash" /></div><div style={{flex: 1}}><div className="alerta-t">{x.c.nombre}</div><div className="alerta-x">Debe {listaMeses(x.d)} · {fmtARS(x.d.length * Number(x.c.honorario || 0))}</div>
        <div className="row"><button className="btn sm wa" onClick={() => wa(x.c, 'honorario', {mes: listaMeses(x.d), monto: fmtARS(x.d.length * Number(x.c.honorario || 0))})}><Icon n="wa" sm /> Recordarle</button>{x.d.map(m => <button key={m} className="btn sm" onClick={() => pagar(x.c, m)}>Pagó {mesNombre(m)}</button>)}</div></div></div>)}
    </div></div>}
    <div className="card mt20" style={{'--hc': '#d0851a'}}><div className="card-head"><div><h2>Trabajos eventuales</h2><p className="small muted">Los pendientes de cobro y los cobrados en {mesNombre(ym)}.</p></div>
      <div className="row">{aCobrar > 0 && <span className="badge warn">A cobrar {fmtARS(aCobrar)}</span>}<button className="btn sm primary" onClick={() => trabajo(null)}><Icon n="plus" sm /> Nuevo trabajo</button></div></div>
      <div className="card-body">{abiertos.length || cobradosMes.length ? [...abiertos, ...cobradosMes].map(t => <FilaTrabajo key={t.id} t={t} />) : <Empty ic="wallet">{D.clientes.length ? 'No hay trabajos pendientes ni cobrados este mes.' : 'Todavía no hay clientes.'}</Empty>}</div></div>
  </>;
}
