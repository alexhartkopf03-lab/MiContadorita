import {useNavigate, useParams, Link} from 'react-router-dom';
import {useData} from '../data/store.jsx';
import {Icon, Avatar, CatBadge, Bar, Pct, Empty, useUI} from '../components/ui.jsx';
import {BadgeEstado, MensajeEstado, BloqueRecat, notaNivel, useWhatsApp, NoEncontrado} from '../components/comunes.jsx';
import {fmtARS, fmtNum, parseMonto, hoy, ymOf, addYM, ymLabel, mesNombre} from '../lib/utils.js';
import {mensuales, getCliente, esEventual, analizar, facturado} from '../lib/negocio.js';

export function AvisoTopes(){
  const {D} = useData(); const c = D.config;
  return <div className="note info"><Icon n="info" /><div>Topes {c.topesVigencia ? <>vigentes desde <b>{c.topesVigencia}</b></> : 'cargados por vos'}. Acordate de actualizarlos cada vez que ARCA publique la tabla nueva (dos veces por año), en <Link to="/config">Configuración</Link>.</div></div>;
}

export function Facturacion(){
  const {D} = useData(); const nav = useNavigate();
  const cur = ymOf(hoy()); const desde = addYM(cur, -12), hasta = addYM(cur, -1);
  const lista = mensuales(D);
  return <>
    <div className="page-head"><div><h1>Facturación y categoría</h1><p>Lo facturado de {ymLabel(desde)} a {ymLabel(hasta)} (últimos 12 meses cerrados) contra el tope de cada categoría.</p></div></div>
    <AvisoTopes />
    <div className="mt20">{!lista.length ? <div className="card"><Empty ic="users">Todavía no hay clientes mensuales.</Empty></div> :
      <div className="table-card"><table className="tabla"><thead><tr><th>Cliente</th><th>Cat.</th><th className="r">Facturado 12 meses</th><th>Uso del tope</th><th>Situación</th><th></th></tr></thead><tbody>
        {lista.map(c => { const a = analizar(D, c); return <tr key={c.id} className="link" onClick={e => { if (!e.target.closest('a,button')) nav(`/facturacion/${c.id}`); }}>
          <td className="td-main"><div className="who"><Avatar c={c} /><div><div className="cli-name">{c.nombre}</div><div className="cli-sub">{c.actividad === 'bienes' ? 'Venta de bienes' : 'Servicios'}{a.faltan > 0 && <> · <span style={{color: 'var(--warn)'}}>{a.faltan} {a.faltan === 1 ? 'mes' : 'meses'} sin cargar</span></>}</div></div></div></td>
          <td data-label="Categoría"><CatBadge cat={c.categoria} /></td>
          <td data-label="Facturado 12 meses" className="r num">{fmtARS(a.total)}</td>
          <td data-label="Uso del tope"><div className="usage"><Bar a={a} thin /><div className="bar-meta" style={{marginTop: 4}}><Pct a={a} /><span className="small num">{fmtARS(a.tope)}</span></div></div></td>
          <td data-label="Situación"><span style={{whiteSpace: 'nowrap'}}><BadgeEstado a={a} />{(a.estado === 'sube' || a.estado === 'baja') && <span className="small muted"> → {a.sugerida}</span>}</span></td>
          <td className="td-actions"><div className="row"><Link className="btn sm" to={`/facturacion/${c.id}`}>Cargar meses <Icon n="arrow" sm /></Link></div></td></tr>; })}
      </tbody></table></div>}</div>
    {D.clientes.length > lista.length && <p className="small faint mt12">Los clientes eventuales no aparecen acá porque no se les sigue la categoría.</p>}
  </>;
}

function ResumenFact({D, c, a}){
  return <>
    <div className="grid g3">
      <div className="stat"><div className="stat-l">Facturado últimos 12 meses</div><div className="stat-v">{fmtARS(a.total)}</div><div className="small muted" style={{textTransform: 'capitalize'}}>{ymLabel(a.desde)} – {ymLabel(a.hasta)}</div></div>
      <div className="stat"><div className="stat-l">Tope categoría {c.categoria}</div><div className="stat-v">{fmtARS(a.tope)}</div><div className="small muted">{a.cargados} de 12 meses cargados</div></div>
      <div className="stat"><div className="stat-l">Margen hasta el tope</div><div className="stat-v" style={{color: `var(--${a.nivel === 'ok' ? 'ok' : a.nivel})`}}>{fmtARS(a.margen)}</div><div className="small muted">{a.total > a.tope ? 'Superó el tope por ' + fmtARS(a.total - a.tope) : 'disponible'}</div></div>
    </div>
    <div className="mt20"><Bar a={a} /><div className="bar-meta"><span><Pct a={a} /> usado del tope</span><span><BadgeEstado a={a} /></span></div></div>
    <div className={`note ${notaNivel(a)} mt16`}><Icon n={a.estado === 'ok' ? 'check' : a.estado === 'baja' ? 'info' : 'alert'} /><div><MensajeEstado D={D} c={c} a={a} /></div></div>
    <div className="mt20"><div className="small muted" style={{marginBottom: 8}}>Categoría actual <span className="badge pri">{c.categoria}</span>{a.sugerida && a.sugerida !== c.categoria && <> · Le correspondería <span className="badge warn">{a.sugerida}</span></>}{!a.sugerida && <> · <span className="badge bad">Supera todas las categorías</span></>}</div>
      <div className="cats">{D.config.topes.map(t => <div key={t.cat} className={`${t.cat === c.categoria ? 'act' : ''} ${t.cat === a.sugerida && t.cat !== c.categoria ? 'sug' : ''}`} title={`Tope ${fmtARS(t.tope)}`}><b>{t.cat}</b>{(t.tope / 1e6).toLocaleString('es-AR', {maximumFractionDigits: 1})} M</div>)}</div></div>
    <BloqueRecat D={D} c={c} />
  </>;
}

function MesInput({c, ym, i}){
  const {setFacturado} = useData(); const {toast} = useUI();
  const v = facturado(c, ym); const enCalc = i >= 1; const falta = enCalc && v === undefined;
  const guardar = e => {
    const raw = e.target.value.trim();
    if (raw === ''){ if (v !== undefined){ setFacturado(c.id, ym, undefined); toast('Guardado'); } return; }
    const n = parseMonto(raw);
    if (isNaN(n) || n < 0){ toast('Ese monto no es válido', 'alert'); e.target.value = fmtNum(v); return; }
    e.target.value = fmtNum(n);
    if (n !== v){ setFacturado(c.id, ym, n); toast('Guardado'); }
  };
  return <label className={`field mes-in ${i === 0 ? 'cur' : ''} ${falta ? 'missing' : ''}`}>
    <span className="label"><span>{ymLabel(ym)}</span><span className="faint" style={{textTransform: 'none'}}>{i === 0 ? 'en curso' : falta ? 'sin cargar' : ''}</span></span>
    <div className="input-money"><input key={String(v)} inputMode="decimal" defaultValue={fmtNum(v)} placeholder="0,00" aria-label={`Facturado en ${ymLabel(ym)}`} onBlur={guardar} onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }} /></div>
  </label>;
}

export function FacturacionCliente(){
  const {id} = useParams(); const {D} = useData(); const nav = useNavigate(); const wa = useWhatsApp();
  const c = getCliente(D, id); if (!c || esEventual(c)) return <NoEncontrado />;
  const a = analizar(D, c); const cur = ymOf(hoy());
  const meses = []; for (let i = 0; i <= 12; i++) meses.push(addYM(cur, -i));
  return <>
    <Link className="back" to="/facturacion"><Icon n="left" sm /> Facturación</Link>
    <div className="page-head"><div className="title-who"><Avatar c={c} size="lg" /><div><h1>{c.nombre}</h1><p>Categoría actual {c.categoria} · {c.actividad === 'bienes' ? 'Venta de bienes' : 'Servicios'}</p></div></div>
      <div className="row"><div style={{minWidth: 220}}><select value={c.id} onChange={e => nav(`/facturacion/${e.target.value}`)} aria-label="Elegir cliente">{mensuales(D).map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></div></div></div>
    <div className="card card-pad"><ResumenFact D={D} c={c} a={a} /></div>
    <div className="card mt20"><div className="card-head"><div><h2>Facturación mensual</h2><p className="small muted">Escribí el total facturado de cada mes. Se guarda solo.</p></div><button className="btn sm wa" onClick={() => wa(c, 'documentacion', {mes: mesNombre(addYM(cur, -1))})}><Icon n="wa" sm /> Pedir facturación</button></div>
      <div className="card-body"><div className="meses">{meses.map((ym, i) => <MesInput key={ym} c={c} ym={ym} i={i} />)}</div>
        <p className="small muted mt16">El mes en curso no entra en el cálculo de los últimos 12 meses hasta que termine.</p></div></div>
    <div className="mt20"><AvisoTopes /></div>
  </>;
}
