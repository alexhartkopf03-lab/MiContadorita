/* Piezas de dominio compartidas entre pantallas. */
import {Link} from 'react-router-dom';
import {useData} from '../data/store.jsx';
import {Icon, Avatar, Field, Opts, ModalForm, useUI, useFormModal, Empty} from './ui.jsx';
import {CATS, fmtARS, fmtNum, parseMonto, fmtFecha, hoy, iso, cap, relDia, sameDay, DIAS, DIAS_CORTO, ymLabel, telWa, llenar, primerNombre, uid, plural} from '../lib/utils.js';
import {ESTADOS, TIPOS, analizarRecat, proximaRecat, estadoTrabajo, trabajosDe, getCliente, esEventual, ordenar, TRABAJOS_SUGERIDOS} from '../lib/negocio.js';

export const BadgeEstado = ({a}) => <span className={`badge ${ESTADOS[a.estado].badge}`}>{ESTADOS[a.estado].txt}</span>;
export const notaNivel = a => a.estado === 'ok' ? 'ok' : a.estado === 'baja' ? 'info' : a.nivel === 'ok' ? 'bad' : a.nivel;

export function MensajeEstado({D, c, a}){
  const rec = proximaRecat(D);
  const m = {
    ok: <>Está dentro de su categoría. Le quedan <b>{fmtARS(a.margen)}</b> de margen hasta el tope.</>,
    atento: <>Usó más del 80% del tope de la categoría {c.categoria}. Le quedan <b>{fmtARS(a.margen)}</b>. Conviene seguirlo de cerca.</>,
    critico: <>Está muy cerca del tope (más del 95%). Le quedan solo <b>{fmtARS(a.margen)}</b>. Si sigue facturando así, en la recategorización de {rec} va a tener que subir de categoría.</>,
    sube: <>Lo facturado en los últimos 12 meses supera el tope de la categoría {c.categoria}. En la recategorización de {rec} le corresponde la <b>categoría {a.sugerida}</b>.</>,
    baja: <>Lo facturado entra en una categoría menor. En la recategorización de {rec} puede bajar a la <b>categoría {a.sugerida}</b> y pagar una cuota más baja.</>,
    exclusion: <>Superó el tope máximo del monotributo (categoría {CATS[CATS.length - 1]}). <b>Riesgo de exclusión</b>: hay que analizar el pase a Responsable Inscripto.</>,
  }[a.estado];
  return <>{m}{a.faltan > 0 && <><br /><span className="small">Atención: {a.faltan === 1 ? 'hay 1 mes' : `hay ${a.faltan} meses`} sin cargar, así que el total puede ser mayor.</span></>}</>;
}
export function mensajeCliente(D, a){
  const rec = proximaRecat(D);
  return {
    ok: `Estás dentro de tu categoría y te queda un margen de ${fmtARS(a.margen)} hasta el tope.`,
    atento: `Ya usaste más del 80% del tope de tu categoría. Te quedan ${fmtARS(a.margen)} de margen; conviene que lo sigamos de cerca.`,
    critico: `Estás muy cerca del tope de tu categoría (te quedan ${fmtARS(a.margen)}). Es probable que en la recategorización de ${rec} tengas que subir de categoría.`,
    sube: `Lo que facturaste en los últimos 12 meses supera el tope de tu categoría actual. En la recategorización de ${rec} te corresponde pasar a la categoría ${a.sugerida}.`,
    baja: `Lo que facturaste entra en una categoría menor. En la recategorización de ${rec} podés bajar a la categoría ${a.sugerida} y pagar una cuota más baja.`,
    exclusion: 'Lo facturado supera el tope máximo del monotributo. Necesitamos conversar para analizar tu situación lo antes posible.',
  }[a.estado];
}
export function BloqueRecat({D, c, compacto}){
  const r = analizarRecat(D, c);
  const badge = {mantiene: <span className="badge ok">Mantiene {c.categoria}</span>, sube: <span className="badge bad">Sube a {r.sugerida}</span>, baja: <span className="badge info">Puede bajar a {r.sugerida}</span>, exclusion: <span className="badge bad">Supera el máximo</span>}[r.estado];
  const texto = {
    mantiene: <>Con lo facturado en el período mantiene la <b>categoría {c.categoria}</b>.</>,
    sube: <>Con lo facturado en el período tiene que <b>subir de la categoría {c.categoria} a la {r.sugerida}</b>.</>,
    baja: <>Con lo facturado en el período puede <b>bajar de la categoría {c.categoria} a la {r.sugerida}</b>.</>,
    exclusion: <>Lo facturado en el período <b>supera el tope máximo</b> del monotributo: riesgo de exclusión.</>,
  }[r.estado];
  const faltan = [];
  if (r.abiertos) faltan.push(r.abiertos === 1 ? '1 mes todavía no terminó' : `${r.abiertos} meses todavía no terminaron`);
  if (r.sinCargar) faltan.push(r.sinCargar === 1 ? '1 mes está sin cargar' : `${r.sinCargar} meses están sin cargar`);
  return <div className={`recat ${compacto ? 'mt16' : 'mt20'}`}>
    <div className="row" style={{justifyContent: 'space-between'}}><div><div className="stat-l">Para la recategorización de <b>{r.label}</b></div><div className="small muted">Período {ymLabel(r.desde)} – {ymLabel(r.hasta)}</div></div>{badge}</div>
    <div className="stat-v mt8">{fmtARS(r.total)}</div>
    <p className="small mt8">{texto}{faltan.length > 0 && <span className="muted"> Ojo: {faltan.join(' y ')}, así que el total todavía puede crecer.</span>}</p>
  </div>;
}

/* ---------- Vencimientos ---------- */
export function VencRow({v, conCliente = true}){
  const {setHecho} = useData(); const {toast} = useUI();
  const t = TIPOS[v.tipo]; const late = !v.hecho && v.fecha < hoy();
  const toggle = () => {
    if (v.hecho){ setHecho(v.c.id, v.hk, undefined); toast('Marcado como pendiente', 'undo'); }
    else { setHecho(v.c.id, v.hk, iso(hoy())); toast('¡Listo! Marcado como hecho'); }
  };
  const lbl = v.hecho ? 'Marcar como pendiente' : 'Marcar como hecho';
  return <div className={`venc ${v.hecho ? 'is-done' : ''} ${late ? 'is-late' : ''}`}>
    <button className="check" onClick={toggle} title={lbl} aria-label={lbl}><Icon n="check" /></button>
    <div className="venc-body">
      <div className="venc-title"><span className={`dot ${t.cls}`} />{t.label}{v.detalle && <span className="muted"> ({v.detalle})</span>}{conCliente && <> <span className="muted">·</span> <Link to={`/clientes/${v.c.id}`}>{v.c.nombre}</Link></>}</div>
      <div className="venc-meta">{cap(DIAS_CORTO[v.fecha.getDay()])} {fmtFecha(v.fecha)}{v.movido && <> · <span title={`El ${fmtFecha(v.orig)} cae ${DIAS[v.orig.getDay()]}`}>pasa al día hábil siguiente (el {v.orig.getDate()} es {DIAS[v.orig.getDay()]})</span></>}{v.hecho && ` · hecho el ${fmtFecha(v.hecho)}`}</div>
    </div>
    {v.hecho ? <span className="badge ok">Hecho</span> : late ? <span className="badge bad">Vencido</span> : <span className={`badge ${sameDay(v.fecha, hoy()) ? 'warn' : ''}`}>{relDia(v.fecha)}</span>}
  </div>;
}

/* ---------- WhatsApp ---------- */
function ModalWa({c, tipo, vars, close}){
  const {D} = useData(); const {toast} = useUI();
  const msg0 = llenar(D.config.plantillas[tipo], {nombre: primerNombre(c.nombre), contadora: D.config.contadora.nombre || '', ...vars});
  const tel = telWa(c.whatsapp);
  const copiar = async () => { const t = document.getElementById('wa-msg').value; try { await navigator.clipboard.writeText(t); toast('Mensaje copiado'); } catch { toast('No se pudo copiar', 'alert'); } };
  const abrir = () => { const t = document.getElementById('wa-msg').value; window.open(`https://wa.me/${tel}?text=${encodeURIComponent(t)}`, '_blank', 'noopener'); close(); };
  return <>
    <div className="modal-b">
      <div className="row" style={{marginBottom: 14}}><span className="alerta-ic" style={{background: '#e3f4ea', color: '#177a45'}}><Icon n="wa" /></span><div><div className="cli-name">{c.nombre}</div><div className="small muted">{c.whatsapp || 'Sin WhatsApp cargado'}</div></div></div>
      <label className="field"><span>Mensaje (lo podés editar antes de enviarlo)</span><textarea id="wa-msg" rows="5" defaultValue={msg0} /></label>
      {!tel ? <div className="note warn mt12"><Icon n="alert" /><div>Este cliente no tiene WhatsApp cargado. Podés copiar el mensaje o <Link to={`/clientes/${c.id}`} onClick={close}>cargar el número</Link>.</div></div>
        : <p className="small muted mt8">Se abre WhatsApp con el mensaje listo; lo enviás vos desde ahí.</p>}
    </div>
    <div className="modal-f"><button className="btn" onClick={copiar}><Icon n="copy" /> Copiar</button>{tel && <button className="btn primary" onClick={abrir}><Icon n="wa" /> Abrir WhatsApp</button>}</div>
  </>;
}
export function useWhatsApp(){
  const abrir = useFormModal();
  return (c, tipo, vars) => abrir(tipo === 'honorario' ? 'Recordar honorario' : 'Pedir facturación', ModalWa, {c, tipo, vars});
}

/* ---------- Pago de honorario mensual ---------- */
function ModalPago({c, ym, close}){
  const {setPago} = useData(); const {toast} = useUI();
  return <ModalForm onSubmit={f => {
    const n = parseMonto(f.monto.value);
    if (isNaN(n) || n < 0){ f.querySelector('[data-f=monto]').classList.add('invalid'); return; }
    setPago(c.id, ym, {fecha: f.fecha.value || iso(hoy()), monto: n}); close(); toast(`Pago de ${primerNombre(c.nombre)} registrado`);
  }} footer={<><button type="button" className="btn" onClick={close}>Cancelar</button><button className="btn primary"><Icon n="check" /> Marcar como pagado</button></>}>
    <p className="muted" style={{marginBottom: 16}}>{c.nombre} · honorario de {ymLabel(ym)}</p>
    <div className="stack" style={{gap: 14}}>
      <label className="field"><span>Fecha de pago</span><input type="date" name="fecha" defaultValue={iso(hoy())} /></label>
      <label className="field" data-f="monto"><span>Monto cobrado</span><div className="input-money"><input name="monto" inputMode="decimal" defaultValue={fmtNum(c.honorario)} /></div><em className="err">Ingresá un monto válido.</em></label>
    </div>
  </ModalForm>;
}
export function usePago(){ const abrir = useFormModal(); return (c, ym) => abrir('Registrar pago', ModalPago, {c, ym}, 'sm'); }

/* ---------- Trabajos eventuales ---------- */
function ModalTrabajo({t, clienteId, close}){
  const {D, guardarTrabajo, borrarTrabajo} = useData(); const {toast, confirmar} = useUI();
  const nuevo = !t;
  const base = t || {clienteId, desc: '', fecha: iso(hoy()), monto: '', terminado: null, cobrado: null};
  const cli = getCliente(D, base.clienteId);
  const fijo = !!cli;
  const submit = f => {
    const desc = f.desc.value.trim(); f.querySelector('[data-f=desc]').classList.toggle('invalid', !desc);
    const monto = f.monto.value.trim() === '' ? 0 : parseMonto(f.monto.value); const mal = isNaN(monto) || monto < 0;
    f.querySelector('[data-f=monto]').classList.toggle('invalid', mal);
    if (!desc || mal) return;
    const h = iso(hoy()); const e = f.estado.value;
    const datos = {desc, fecha: f.fecha.value || h, monto, terminado: e === 'curso' ? null : (base.terminado || h), cobrado: e === 'cobrado' ? (base.cobrado || h) : null};
    guardarTrabajo({...base, id: base.id || uid(), clienteId: fijo ? base.clienteId : f.cliente.value, ...datos});
    toast(nuevo ? 'Trabajo agregado' : 'Cambios guardados'); close();
  };
  const eliminar = async () => {
    if (!await confirmar(<>Se va a eliminar el trabajo <b>{t.desc}</b>. Esto no se puede deshacer.</>, {ok: 'Eliminar', peligro: true, titulo: 'Eliminar trabajo'})) return;
    borrarTrabajo(t.id); toast('Trabajo eliminado');
  };
  return <ModalForm onSubmit={submit} footer={<>{!nuevo && <button type="button" className="btn danger" onClick={eliminar} style={{marginRight: 'auto'}}><Icon n="trash" /> Eliminar</button>}<button type="button" className="btn" onClick={close}>Cancelar</button><button className="btn primary"><Icon n="check" /> Guardar</button></>}>
    <div className="stack" style={{gap: 14}}>
      {fijo ? <div className="who"><Avatar c={cli} /><div><div className="cli-name">{cli.nombre}</div><div className="small muted">{esEventual(cli) ? 'Cliente eventual' : 'Cliente mensual (trabajo aparte del abono)'}</div></div></div>
        : <Field label="Cliente" hint="¿Es alguien nuevo? Primero agregalo en Clientes como eventual."><select name="cliente">{ordenar(D.clientes).map(c => <option key={c.id} value={c.id}>{c.nombre}{esEventual(c) ? ' (eventual)' : ''}</option>)}</select></Field>}
      <label className="field" data-f="desc"><span>¿Qué te pidió?</span><input name="desc" list="dl-trabajos" defaultValue={base.desc} placeholder="Ej.: Alta de monotributo" autoComplete="off" /><em className="err">Contá de qué se trata el trabajo.</em>
        <datalist id="dl-trabajos">{TRABAJOS_SUGERIDOS.map(d => <option key={d} value={d} />)}</datalist></label>
      <div className="form-grid" style={{gap: 14}}>
        <label className="field"><span>Fecha del pedido</span><input type="date" name="fecha" defaultValue={base.fecha} /></label>
        <label className="field" data-f="monto"><span>Honorario</span><div className="input-money"><input name="monto" inputMode="decimal" defaultValue={fmtNum(base.monto)} placeholder="0,00" onBlur={e => { const n = parseMonto(e.target.value); if (e.target.value.trim() && !isNaN(n)) e.target.value = fmtNum(n); }} /></div><em className="err">Ingresá un monto válido.</em></label>
      </div>
      <Field label="Estado"><select name="estado" defaultValue={estadoTrabajo(base)}><Opts items={[['curso', 'En curso'], ['acobrar', 'Terminado, falta cobrar'], ['cobrado', 'Terminado y cobrado']]} /></select></Field>
    </div>
  </ModalForm>;
}
export function useTrabajo(){
  const abrir = useFormModal(); const {D} = useData(); const {toast} = useUI();
  return (t, clienteId) => {
    if (!t && !D.clientes.length) return toast('Primero agregá un cliente', 'alert');
    abrir(t ? 'Editar trabajo' : 'Nuevo trabajo', ModalTrabajo, {t, clienteId}, 'sm');
  };
}
export function FilaTrabajo({t, conCliente = true}){
  const {D, guardarTrabajo} = useData(); const {toast} = useUI();
  const editar = useTrabajo(); const wa = useWhatsApp();
  const c = getCliente(D, t.clienteId); const e = estadoTrabajo(t);
  const set = (cambios, msg, ic) => { guardarTrabajo({...t, ...cambios}); toast(msg, ic); };
  const h = iso(hoy());
  return <div className="venc trab">
    <div className="venc-body"><div className="venc-title">{t.desc}{conCliente && c && <> <span className="muted">·</span> <Link to={`/clientes/${c.id}`}>{c.nombre}</Link></>}</div>
      <div className="venc-meta">Pedido el {fmtFecha(t.fecha)}{t.terminado && ` · terminado el ${fmtFecha(t.terminado)}`} · <b className="num" style={{color: 'var(--text)'}}>{t.monto ? fmtARS(t.monto) : 'sin monto'}</b></div></div>
    {e === 'cobrado' ? <span className="badge ok">Cobrado el {fmtFecha(t.cobrado)}</span> : e === 'acobrar' ? <span className="badge warn">A cobrar</span> : <span className="badge info">En curso</span>}
    <div className="row trab-acc">
      {e === 'curso' && <button className="btn sm" onClick={() => set({terminado: h}, 'Trabajo terminado. Queda a cobrar')}><Icon n="check" sm /> Terminado</button>}
      {e === 'acobrar' && <><button className="btn sm wa" onClick={() => wa(c, 'honorario', {mes: t.desc.charAt(0).toLowerCase() + t.desc.slice(1), monto: fmtARS(t.monto)})}><Icon n="wa" sm /> Recordar</button>
        <button className="btn sm primary" onClick={() => set({cobrado: h}, 'Cobro registrado')}><Icon n="cash" sm /> Cobrado</button></>}
      {e === 'cobrado' && <button className="btn sm ghost" onClick={() => set({cobrado: null}, 'Vuelve a quedar a cobrar', 'undo')}><Icon n="undo" sm /> Deshacer cobro</button>}
      <button className="btn sm ghost icon" onClick={() => editar(t)} title="Editar trabajo" aria-label="Editar trabajo"><Icon n="edit" sm /></button>
    </div>
  </div>;
}
export function TarjetaTrabajos({c}){
  const {D} = useData(); const nuevo = useTrabajo();
  const ts = trabajosDe(D, c.id); const abiertos = ts.filter(t => !t.cobrado);
  return <div className="card" style={{'--hc': '#d0851a'}}>
    <div className="card-head"><div><h2>{esEventual(c) ? 'Trabajos' : 'Trabajos aparte del abono'}</h2><p className="small muted">{ts.length ? `${plural(ts.length, 'trabajo', 'trabajos')}${abiertos.length ? ` · ${abiertos.length} sin cobrar` : ''}` : 'Lo que te pide de forma puntual.'}</p></div>
      <button className="btn sm primary" onClick={() => nuevo(null, c.id)}><Icon n="plus" sm /> Nuevo trabajo</button></div>
    <div className="card-body">{ts.length ? ts.map(t => <FilaTrabajo key={t.id} t={t} conCliente={false} />) : <p className="faint">Todavía no hay trabajos cargados.</p>}</div>
  </div>;
}

export const NoEncontrado = () => <div className="card"><Empty ic="search">No encontramos ese cliente. <Link to="/clientes">Volver a clientes</Link></Empty></div>;
