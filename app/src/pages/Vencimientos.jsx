import {useState} from 'react';
import {useLocation} from 'react-router-dom';
import {useData} from '../data/store.jsx';
import {Icon, Empty} from '../components/ui.jsx';
import {VencRow} from '../components/comunes.jsx';
import {hoy, iso, parseISO, ymOf, addYM, addDays, ymLabel, fmtFecha, cap, sameDay, DIAS, MESES, primerNombre, plural} from '../lib/utils.js';
import {vencRango, vencidos, TIPOS} from '../lib/negocio.js';

// La vista y el filtro se recuerdan mientras dure la sesión.
const UI = {view: 'lista', filtro: 'semana', hechos: false, calYM: null, calDay: null};

export default function Vencimientos(){
  const loc = useLocation();
  const [, force] = useState(0); const re = () => force(x => x + 1);
  if (loc.state?.filtro && !loc.state.usado){ UI.filtro = loc.state.filtro; UI.view = 'lista'; loc.state.usado = true; }
  return <>
    <div className="page-head"><div><h1>Vencimientos</h1><p>Se generan solos para cada cliente mensual. Si caen en fin de semana, pasan al día hábil siguiente.</p></div>
      <div className="seg" role="tablist"><button className={UI.view === 'lista' ? 'on' : ''} onClick={() => { UI.view = 'lista'; re(); }}><Icon n="list" sm /> Lista</button><button className={UI.view === 'cal' ? 'on' : ''} onClick={() => { UI.view = 'cal'; re(); }}><Icon n="grid" sm /> Calendario</button></div></div>
    {UI.view === 'lista' ? <Lista re={re} /> : <Calendario re={re} />}
    <div className="mt20 legend"><span><i className="dot t-mono" /> Pago del monotributo (día 20)</span><span><i className="dot t-iibb" /> Ingresos Brutos (bimestral o mensual, según el cliente)</span><span><i className="dot t-recat" /> Recategorización (5 de febrero y 5 de agosto)</span></div>
    <p className="small faint mt8">Los feriados no se tienen en cuenta: revisá el calendario oficial cuando un vencimiento caiga cerca de uno.</p>
  </>;
}

function Lista({re}){
  const {D} = useData();
  const t = hoy(); const f = UI.filtro; let list, titulo;
  if (f === 'vencidos'){ list = vencidos(D); titulo = 'Vencidos sin marcar'; }
  else if (f === 'semana'){ list = vencRango(D, t, addDays(t, 6)); titulo = `Del ${fmtFecha(t)} al ${fmtFecha(addDays(t, 6))}`; }
  else if (f === 'mes'){ list = vencRango(D, new Date(t.getFullYear(), t.getMonth(), 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)); titulo = cap(ymLabel(ymOf(t))); }
  else { list = vencRango(D, t, addDays(t, 60)); titulo = 'Próximos 60 días'; }
  const total = list.length; const nHechos = list.filter(v => v.hecho).length;
  if (!UI.hechos) list = list.filter(v => !v.hecho);
  const nV = vencidos(D).length;
  const filas = []; let last = '';
  for (const v of list){
    const k = iso(v.fecha);
    if (k !== last){ filas.push(<div className="day-head" key={'d' + k}>{DIAS[v.fecha.getDay()]} {fmtFecha(v.fecha)}{sameDay(v.fecha, t) ? ' · hoy' : ''}</div>); last = k; }
    filas.push(<VencRow key={v.key} v={v} />);
  }
  return <>
    <div className="row" style={{marginBottom: 16}}>
      <div className="seg">{[['vencidos', `Vencidos${nV ? ` (${nV})` : ''}`], ['semana', 'Esta semana'], ['mes', 'Este mes'], ['proximos', 'Próximos 60 días']].map(([k, l]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => { UI.filtro = k; re(); }}>{l}</button>)}</div>
      <div className="spacer" />
      <label className="switch"><input type="checkbox" checked={UI.hechos} onChange={e => { UI.hechos = e.target.checked; re(); }} /> Mostrar los hechos{nHechos ? ` (${nHechos})` : ''}</label>
    </div>
    <div className="card"><div className="card-head"><h2>{titulo}</h2><span className="small muted">{total - nHechos} pendientes</span></div>
      <div className="card-body">{list.length ? filas : <Empty ic="check">{f === 'vencidos' ? 'No hay nada vencido. ¡Todo al día!' : 'No hay vencimientos pendientes en este período.'}</Empty>}</div></div>
  </>;
}

function Calendario({re}){
  const {D} = useData();
  const t = hoy(); if (!UI.calYM) UI.calYM = ymOf(t);
  const ym = UI.calYM; const [y, m] = ym.split('-').map(Number);
  const first = new Date(y, m - 1, 1), last = new Date(y, m, 0);
  const items = vencRango(D, first, last);
  const byDay = {}; for (const v of items) (byDay[iso(v.fecha)] ||= []).push(v);
  if (!UI.calDay || UI.calDay.slice(0, 7) !== ym) UI.calDay = ymOf(t) === ym ? iso(t) : iso(first);
  const off = (first.getDay() + 6) % 7;
  const cells = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map(d => <div className="cal-dow" key={d}>{d}</div>);
  for (let i = 0; i < off; i++) cells.push(<div className="cal-day out" key={'o' + i} />);
  for (let d = 1; d <= last.getDate(); d++){
    const date = new Date(y, m - 1, d); const k = iso(date); const its = byDay[k] || [];
    const we = date.getDay() === 0 || date.getDay() === 6;
    cells.push(<button key={k} className={`cal-day ${we ? 'we' : ''} ${sameDay(date, t) ? 'today' : ''} ${UI.calDay === k ? 'sel' : ''}`} onClick={() => { UI.calDay = k; re(); }} aria-label={`${d} de ${MESES[m - 1]}: ${its.length} vencimientos`}>
      <span className="n">{d}</span>
      {its.slice(0, 3).map(v => <span key={v.key} className={`chip ${TIPOS[v.tipo].cls} ${v.hecho ? 'done' : ''} ${!v.hecho && v.fecha < t ? 'late' : ''}`} title={`${TIPOS[v.tipo].label}${v.detalle ? ` (${v.detalle})` : ''} · ${v.c.nombre}`}>{TIPOS[v.tipo].short} · {primerNombre(v.c.nombre)}</span>)}
      {its.length > 3 && <span className="more">+{its.length - 3} más</span>}
      <span className="dots">{its.slice(0, 6).map(v => <span key={v.key} className={`dot ${TIPOS[v.tipo].cls}`} style={v.hecho ? {opacity: .35} : undefined} />)}</span>
    </button>);
  }
  const tail = (7 - ((off + last.getDate()) % 7)) % 7; for (let i = 0; i < tail; i++) cells.push(<div className="cal-day out" key={'t' + i} />);
  const sel = parseISO(UI.calDay); const selItems = byDay[UI.calDay] || [];
  const pend = items.filter(v => !v.hecho).length;
  const mover = n => { UI.calYM = addYM(UI.calYM, n); UI.calDay = null; re(); };
  return <>
    <div className="card"><div className="card-head" style={{paddingBottom: 16}}>
      <div className="cal-nav"><button className="btn icon sm" onClick={() => mover(-1)} aria-label="Mes anterior"><Icon n="left" /></button><h2>{ymLabel(ym)}</h2><button className="btn icon sm" onClick={() => mover(1)} aria-label="Mes siguiente"><Icon n="right" /></button></div>
      <div className="row"><span className="small muted hide-m">{pend} pendientes en el mes</span>{ymOf(t) !== ym && <button className="btn sm" onClick={() => { UI.calYM = ymOf(t); UI.calDay = null; re(); }}>Hoy</button>}</div></div>
      <div className="cal">{cells}</div></div>
    <div className="card mt20"><div className="card-head"><h2 style={{textTransform: 'capitalize'}}>{DIAS[sel.getDay()]} {fmtFecha(sel)}</h2><span className="small muted">{plural(selItems.length, 'vencimiento', 'vencimientos')}</span></div>
      <div className="card-body">{selItems.length ? selItems.map(v => <VencRow key={v.key} v={v} />) : <p className="faint">No hay vencimientos este día. Tocá otro día del calendario para ver los suyos.</p>}</div></div>
  </>;
}
