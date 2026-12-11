import {Link} from 'react-router-dom';
import {useData} from '../data/store.jsx';
import {Icon, Avatar, Empty} from '../components/ui.jsx';
import {VencRow, FilaTrabajo, useWhatsApp} from '../components/comunes.jsx';
import {hoy, iso, ymOf, addDays, fmtFecha, fmtARS, mesNombre, cap, fechaLarga, primerNombre, listaMeses, plural} from '../lib/utils.js';
import {vencRango, vencidos, resumenHonorarios, calcAlertas, porCliente, trabajosAbiertos, sumaMontos, deudaCliente, mensuales} from '../lib/negocio.js';
import {useFormCliente} from './Clientes.jsx';

function Grupos({list}){
  return porCliente(list).map(g => <div className="grupo" key={g.c.id}>
    <div className="grupo-head"><Link className="who" to={`/clientes/${g.c.id}`}><Avatar c={g.c} size="sm" />{g.c.nombre}</Link><span className="small muted">{plural(g.items.length, 'pendiente', 'pendientes')}</span></div>
    {g.items.map(v => <VencRow key={v.key} v={v} conCliente={false} />)}</div>);
}

function Alerta({x}){
  const wa = useWhatsApp(); const {guardarTrabajo} = useData();
  const {c} = x; const linkF = `/facturacion/${c.id}`;
  const verFact = <Link className="btn sm" to={linkF}>Ver facturación</Link>;
  const m = {
    exclusion: [`${c.nombre} superó el tope máximo`, 'Riesgo de exclusión del monotributo.', verFact],
    sube: [`${c.nombre} tiene que recategorizarse`, x.a && `Superó el tope de la categoría ${c.categoria}: le corresponde la ${x.a.sugerida}.`, verFact],
    tope: [`${c.nombre} está cerca del tope`, x.a && `Usó el ${Math.round(x.a.pct)}% del tope de la categoría ${c.categoria}.`, verFact],
    baja: [`${c.nombre} podría bajar de categoría`, x.a && `Lo facturado entra en la categoría ${x.a.sugerida}.`, verFact],
    falta: [`Falta la facturación de ${x.ym && mesNombre(x.ym)}`, `De ${c.nombre}.`, <>
      <button className="btn sm wa" onClick={() => wa(c, 'documentacion', {mes: mesNombre(x.ym)})}><Icon n="wa" sm /> Pedírsela</button><Link className="btn sm" to={linkF}>Cargar</Link></>],
    deuda: [`${c.nombre} debe ${x.d && (x.d.length === 1 ? '1 honorario' : x.d.length + ' honorarios')}`, x.d && `${cap(listaMeses(x.d))} · ${fmtARS(x.d.length * Number(c.honorario || 0))} en total.`, <>
      <button className="btn sm wa" onClick={() => wa(c, 'honorario', {mes: listaMeses(x.d), monto: fmtARS(x.d.length * Number(c.honorario || 0))})}><Icon n="wa" sm /> Recordarle</button><Link className="btn sm" to="/honorarios">Ver honorarios</Link></>],
    trabajo: [`${c.nombre} tiene un trabajo sin pagar`, x.t && `${x.t.desc} · ${x.t.monto ? fmtARS(x.t.monto) : 'sin monto'} · terminado el ${fmtFecha(x.t.terminado)}.`, x.t && <>
      <button className="btn sm wa" onClick={() => wa(c, 'honorario', {mes: x.t.desc.charAt(0).toLowerCase() + x.t.desc.slice(1), monto: fmtARS(x.t.monto)})}><Icon n="wa" sm /> Recordarle</button>
      <button className="btn sm" onClick={() => guardarTrabajo({...x.t, cobrado: iso(hoy())})}>Ya pagó</button></>],
  }[x.tipo];
  return <div className="alerta"><div className={`alerta-ic ${x.nivel}`}><Icon n={x.ic} /></div><div style={{flex: 1, minWidth: 0}}><div className="alerta-t">{m[0]}</div><div className="alerta-x">{m[1]}</div><div className="row">{m[2]}</div></div></div>;
}

export default function Inicio(){
  const {D} = useData(); const nuevoCliente = useFormCliente();
  const t = hoy(); const cur = ymOf(t); const cfg = D.config.contadora;
  const saludo = <h1>Hola{cfg.nombre ? ', ' + primerNombre(cfg.nombre.replace(/^(cra?\.?|lic\.?)\s+/i, '')) : ''}</h1>;
  if (!D.clientes.length) return <>
    <div className="page-head"><div>{saludo}<p>{cap(fechaLarga(t))}</p></div></div>
    <div className="card card-pad"><Empty ic="users">Todavía no cargaste clientes.<br /><br /><button className="btn primary" onClick={() => nuevoCliente(null)}><Icon n="plus" /> Agregar el primer cliente</button></Empty></div>
  </>;
  const semana = vencRango(D, t, addDays(t, 6)).filter(v => !v.hecho);
  const venc = vencidos(D);
  const h = resumenHonorarios(D, cur);
  const alertas = calcAlertas(D);
  const abiertos = trabajosAbiertos(D); const aCobrarTrab = sumaMontos(abiertos.filter(x => x.terminado)); const enCurso = abiertos.filter(x => !x.terminado);
  const deudaTotal = mensuales(D).reduce((s, c) => s + deudaCliente(c).length * Number(c.honorario || 0), 0);
  const subPend = [deudaTotal && `+ ${fmtARS(deudaTotal)} de meses anteriores`, aCobrarTrab && `+ ${fmtARS(aCobrarTrab)} de trabajos`].filter(Boolean);
  return <>
    <div className="page-head"><div>{saludo}<p>{cap(fechaLarga(t))}</p></div></div>
    {!cfg.nombre && <div className="note pri" style={{marginBottom: 20}}><Icon n="user" /><div><b>Completá tus datos.</b> Tu nombre, matrícula y contacto aparecen en los resúmenes que les mandás a tus clientes. <Link to="/config">Ir a Configuración</Link></div></div>}
    <div className="grid g4">
      <div className="card kpi ok"><div className="kpi-label"><Icon n="cash" sm /> Cobrado en {mesNombre(cur)}</div><div className="kpi-value">{fmtARS(h.cobrado)}</div><div className="kpi-sub">{h.pagaron.length} de {h.pagaron.length + h.faltan.length} abonos{h.nTrab ? ` + ${plural(h.nTrab, 'trabajo', 'trabajos')}` : ''}</div></div>
      <div className={`card kpi ${h.pendiente ? 'warn' : ''}`}><div className="kpi-label"><Icon n="clock" sm /> Pendiente de {mesNombre(cur)}</div><div className="kpi-value">{fmtARS(h.pendiente)}</div><div className="kpi-sub">{subPend.length ? subPend.map((s, i) => <div key={i}>{s}</div>) : 'Sin deudas anteriores'}</div></div>
      <div className="card kpi"><div className="kpi-label"><Icon n="calendar" sm /> Esta semana</div><div className="kpi-value">{semana.length}</div><div className="kpi-sub">vencimientos pendientes</div></div>
      <div className={`card kpi ${venc.length ? 'bad' : 'ok'}`}><div className="kpi-label"><Icon n="alert" sm /> Vencidos</div><div className="kpi-value">{venc.length}</div><div className="kpi-sub">{venc.length ? 'sin marcar como hechos' : 'Todo al día'}</div></div>
    </div>
    <div className="grid g-dash mt20">
      <div className="stack">
        {venc.length > 0 && <div className="card"><div className="card-head"><h2 style={{color: 'var(--bad)'}}>Vencidos</h2><Link className="small" to="/vencimientos" state={{filtro: 'vencidos'}}>Ver todos</Link></div><div className="card-body"><Grupos list={venc} /></div></div>}
        <div className="card"><div className="card-head"><div><h2>Esta semana</h2><p className="small muted">Del {fmtFecha(t)} al {fmtFecha(addDays(t, 6))}</p></div><Link className="small" to="/vencimientos">Ver calendario</Link></div>
          <div className="card-body">{semana.length ? <Grupos list={semana} /> : <Empty ic="check">No hay vencimientos pendientes en los próximos 7 días.</Empty>}</div></div>
        {enCurso.length > 0 && <div className="card" style={{'--hc': '#d0851a'}}><div className="card-head"><h2>Trabajos en curso</h2><Link className="small" to="/honorarios">Ver todos</Link></div><div className="card-body">{enCurso.map(x => <FilaTrabajo key={x.id} t={x} />)}</div></div>}
      </div>
      <div className="card"><div className="card-head"><h2>Alertas</h2><span className={`badge ${alertas.length ? 'warn' : 'ok'}`}>{alertas.length}</span></div>
        <div className="card-body">{alertas.length ? alertas.map((x, i) => <Alerta key={i} x={x} />) : <Empty ic="check">Sin alertas. ¡Todo en orden!</Empty>}</div></div>
    </div>
  </>;
}
