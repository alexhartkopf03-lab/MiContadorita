import {useState} from 'react';
import {Link, useNavigate, useParams} from 'react-router-dom';
import {useData} from '../data/store.jsx';
import {Icon, Avatar, CatBadge, Bar, Pct, Empty, Opts, ModalForm, useUI, useFormModal} from '../components/ui.jsx';
import {BadgeEstado, MensajeEstado, BloqueRecat, notaNivel, VencRow, TarjetaTrabajos, useWhatsApp, useTrabajo, NoEncontrado} from '../components/comunes.jsx';
import {TarjetaClaves} from './Claves.jsx';
import {CATS, PROVINCIAS, fmtARS, fmtNum, parseMonto, fmtCuit, validarCuit, normal, hoy, ymOf, addYM, addDays, ymLabel, fmtFecha, telWa, uid, plural} from '../lib/utils.js';
import {iibbTexto, iibbFrecuencia, IIBB_FRECUENCIAS, ordenar, mensuales, esEventual, getCliente, analizar, ESTADOS, vencidos, vencRango, activoEn, pagoDe, trabajosDe, sumaMontos} from '../lib/negocio.js';

/* ---------- Lista ---------- */
export function Clientes(){
  const {D} = useData(); const nuevo = useFormCliente(); const nav = useNavigate();
  const [q, setQ] = useState(''); const [tipo, setTipo] = useState(() => sessionStorage.getItem('cliTipo') || 'todos');
  const setT = v => { setTipo(v); sessionStorage.setItem('cliTipo', v); };
  const nM = mensuales(D).length, nE = D.clientes.length - nM;
  const qq = normal(q);
  const list = ordenar(D.clientes).filter(c => tipo === 'todos' || c.tipo === tipo).filter(c => !qq || normal(`${c.nombre} ${c.cuit} ${c.cuit.replace(/\D/g, '')} ${c.rubro} ${c.provincia}`).includes(qq));
  return <>
    <div className="page-head"><div><h1>Clientes</h1><p>{[plural(nM, 'mensual', 'mensuales'), nE && plural(nE, 'eventual', 'eventuales')].filter(Boolean).join(' · ')}</p></div>
      <button className="btn primary" onClick={() => nuevo(null, tipo === 'eventual' ? 'eventual' : 'mensual')}><Icon n="plus" /> Nuevo cliente</button></div>
    <div className="row" style={{marginBottom: 16}}>
      <div className="search"><Icon n="search" /><input type="search" placeholder="Buscar por nombre, CUIT o rubro" value={q} onChange={e => setQ(e.target.value)} autoComplete="off" /></div>
      <div className="seg cli-seg">{[['todos', 'Todos'], ['mensual', 'Mensuales'], ['eventual', 'Eventuales']].map(([k, l]) => <button key={k} className={tipo === k ? 'on' : ''} onClick={() => setT(k)}>{l}</button>)}</div>
    </div>
    {!D.clientes.length ? <div className="card"><Empty ic="users">Todavía no hay clientes cargados.</Empty></div>
      : !list.length ? <div className="card"><Empty ic="search">No encontramos clientes con esa búsqueda.</Empty></div>
      : <div className="table-card"><table className="tabla"><thead><tr><th>Cliente</th><th>CUIT</th><th>Tipo</th><th>Cat.</th><th>Uso del tope / trabajos</th><th className="r">Honorario</th></tr></thead><tbody>
        {list.map(c => {
          const sub = <div className="cli-sub">{c.rubro}{c.rubro && c.provincia ? ' · ' : ''}{c.provincia}</div>;
          const go = () => nav(`/clientes/${c.id}`);
          if (esEventual(c)){
            const ts = trabajosDe(D, c.id); const ab = ts.filter(t => !t.cobrado);
            return <tr key={c.id} className="link" onClick={go}>
              <td className="td-main"><div className="who"><Avatar c={c} /><div><div className="cli-name">{c.nombre}</div>{sub}</div></div></td>
              <td data-label="CUIT" className="num">{c.cuit}</td>
              <td data-label="Tipo"><span className="badge evt">Eventual</span></td>
              <td data-label="Cat.">—</td>
              <td data-label="Trabajos">{ts.length ? <>{plural(ts.length, 'trabajo', 'trabajos')}{ab.length > 0 && <> · <span style={{color: 'var(--warn)'}}>{ab.length} sin cobrar</span></>}</> : <span className="faint">Sin trabajos</span>}</td>
              <td data-label="Honorario" className="r muted">Por trabajo</td></tr>;
          }
          const a = analizar(D, c);
          return <tr key={c.id} className="link" onClick={go}>
            <td className="td-main"><div className="who"><Avatar c={c} /><div><div className="cli-name">{c.nombre}</div>{sub}</div></div></td>
            <td data-label="CUIT" className="num">{c.cuit}</td>
            <td data-label="Tipo"><span className="badge pri">Mensual</span></td>
            <td data-label="Categoría"><CatBadge cat={c.categoria} /></td>
            <td data-label="Uso del tope"><div className="usage"><Bar a={a} thin /><div className="bar-meta" style={{marginTop: 4}}><Pct a={a} />{a.estado !== 'ok' && <span className="small">{ESTADOS[a.estado].txt}</span>}</div></div></td>
            <td data-label="Honorario" className="r num">{fmtARS(c.honorario)}</td></tr>;
        })}
      </tbody></table></div>}
  </>;
}

/* ---------- Ficha ---------- */
export function Ficha(){
  const {id} = useParams(); const {D, borrarCliente} = useData(); const {confirmar, toast} = useUI();
  const editar = useFormCliente(); const wa = useWhatsApp(); const trabajo = useTrabajo(); const nav = useNavigate();
  const c = getCliente(D, id); if (!c) return <NoEncontrado />;
  const eliminar = async () => {
    if (!await confirmar(<>Se va a eliminar a <b>{c.nombre}</b> junto con su facturación, vencimientos, honorarios, trabajos y claves. Esto no se puede deshacer.</>, {ok: 'Eliminar', peligro: true})) return;
    await borrarCliente(c.id); toast('Cliente eliminado'); nav('/clientes');
  };
  const waLink = c.whatsapp ? <a href={`https://wa.me/${telWa(c.whatsapp)}`} target="_blank" rel="noopener noreferrer">{c.whatsapp}</a> : <span className="faint">Sin cargar</span>;
  const mail = c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : <span className="faint">Sin cargar</span>;
  const notas = <div className="card"><div className="card-head"><h2>Notas</h2></div><div className="card-body">{c.notas ? <p style={{whiteSpace: 'pre-wrap'}}>{c.notas}</p> : <p className="faint">Sin notas.</p>}</div></div>;
  const borrar = <div className="row"><button className="btn danger" onClick={eliminar}><Icon n="trash" /> Eliminar cliente</button></div>;

  if (esEventual(c)){
    const ts = trabajosDe(D, c.id); const cobrado = sumaMontos(ts.filter(t => t.cobrado)); const aCobrar = sumaMontos(ts.filter(t => t.terminado && !t.cobrado));
    return <>
      <Link className="back" to="/clientes"><Icon n="left" sm /> Clientes</Link>
      <div className="page-head"><div className="title-who"><Avatar c={c} size="lg" /><div><h1>{c.nombre}</h1><p>{c.rubro && c.rubro + ' · '}<span className="badge evt">Cliente eventual</span></p></div></div>
        <div className="row"><button className="btn primary" onClick={() => trabajo(null, c.id)}><Icon n="plus" /> Nuevo trabajo</button><button className="btn" onClick={() => editar(c)}><Icon n="edit" /> Editar</button></div></div>
      <div className="grid g2" style={{alignItems: 'start'}}>
        <div className="stack">
          <div className="card"><div className="card-head"><h2>Datos</h2></div><div className="card-body"><dl className="datos">
            <dt>CUIT</dt><dd className="num">{c.cuit}</dd>
            <dt>Tipo</dt><dd>Eventual: te pide trabajos puntuales, sin abono mensual</dd>
            <dt>Provincia</dt><dd>{c.provincia || '—'}</dd>
            <dt>WhatsApp</dt><dd>{waLink}</dd>
            <dt>Mail</dt><dd>{mail}</dd>
            <dt>Cobrado en total</dt><dd className="num">{fmtARS(cobrado)}</dd>
            {aCobrar > 0 && <><dt>A cobrar</dt><dd className="num" style={{color: 'var(--warn)'}}>{fmtARS(aCobrar)}</dd></>}
          </dl></div></div>
          <TarjetaTrabajos c={c} />
        </div>
        <div className="stack">
          <TarjetaClaves c={c} />{notas}{borrar}
          <div className="note info"><Icon n="info" /><div>Los clientes eventuales no generan vencimientos ni honorarios mensuales. Si empieza a pagarte un abono, editalo y cambiá el tipo a <b>Mensual</b>.</div></div>
        </div>
      </div>
    </>;
  }

  const a = analizar(D, c); const t = hoy(); const cur = ymOf(t); const prev = addYM(cur, -1);
  const proximos = [...vencidos(D).filter(v => v.c.id === id), ...vencRango(D, t, addDays(t, 45)).filter(v => v.c.id === id && !v.hecho)].slice(0, 6);
  const meses = []; for (let i = 0; i <= 5; i++) meses.push(addYM(cur, -i));
  return <>
    <Link className="back" to="/clientes"><Icon n="left" sm /> Clientes</Link>
    <div className="page-head"><div className="title-who"><Avatar c={c} size="lg" /><div><h1>{c.nombre}</h1><p>{c.rubro || (c.actividad === 'bienes' ? 'Venta de bienes' : 'Servicios')} · Categoría {c.categoria}</p></div></div>
      <div className="row"><button className="btn wa" onClick={() => wa(c, 'documentacion', {mes: ymLabel(prev).split(' ')[0]})}><Icon n="wa" /> Pedir facturación</button><Link className="btn" to={`/resumen/${c.id}`}><Icon n="file" /> Resumen</Link><button className="btn" onClick={() => editar(c)}><Icon n="edit" /> Editar</button></div></div>
    <div className="grid g2" style={{alignItems: 'start'}}>
      <div className="stack">
        <div className="card"><div className="card-head"><h2>Datos</h2></div><div className="card-body"><dl className="datos">
          <dt>CUIT</dt><dd className="num">{c.cuit}</dd>
          <dt>Actividad</dt><dd>{c.actividad === 'bienes' ? 'Venta de bienes' : 'Servicios'}{c.rubro && ' · ' + c.rubro}</dd>
          <dt>Categoría</dt><dd><CatBadge cat={c.categoria} /></dd>
          <dt>Provincia</dt><dd>{c.provincia || '—'}</dd>
          <dt>Ingresos Brutos</dt><dd>{c.iibbDia ? iibbTexto(c) : <span className="faint">Sin vencimiento cargado</span>}</dd>
          <dt>WhatsApp</dt><dd>{waLink}</dd>
          <dt>Mail</dt><dd>{mail}</dd>
          <dt>Honorario mensual</dt><dd className="num">{fmtARS(c.honorario)}</dd>
        </dl></div></div>
        <TarjetaTrabajos c={c} />
        <TarjetaClaves c={c} />
        {notas}{borrar}
      </div>
      <div className="stack">
        <div className="card"><div className="card-head"><h2>Categoría y facturación</h2><Link className="small" to={`/facturacion/${c.id}`}>Cargar facturación</Link></div><div className="card-body">
          <div className="row" style={{justifyContent: 'space-between', marginBottom: 10}}><div><div className="stat-l">Facturado últimos 12 meses</div><div className="stat-v">{fmtARS(a.total)}</div></div><BadgeEstado a={a} /></div>
          <Bar a={a} /><div className="bar-meta"><span><Pct a={a} /> del tope de la categoría {c.categoria}</span><span className="num">{fmtARS(a.tope)}</span></div>
          <div className={`note ${notaNivel(a)} mt16`}><div><MensajeEstado D={D} c={c} a={a} /></div></div>
          <BloqueRecat D={D} c={c} compacto />
        </div></div>
        <div className="card"><div className="card-head"><h2>Próximos vencimientos</h2><Link className="small" to="/vencimientos">Ver todos</Link></div><div className="card-body">{proximos.length ? proximos.map(v => <VencRow key={v.key} v={v} conCliente={false} />) : <Empty ic="check">Nada pendiente en los próximos 45 días.</Empty>}</div></div>
        <div className="card"><div className="card-head"><h2>Honorarios</h2><Link className="small" to="/honorarios">Ir a honorarios</Link></div><div className="card-body">
          {meses.filter(ym => activoEn(c, ym) || pagoDe(c, ym)).map(ym => { const p = pagoDe(c, ym); return <div className="venc" key={ym}><div className="venc-body"><div className="venc-title" style={{textTransform: 'capitalize'}}>{ymLabel(ym)}</div><div className="venc-meta num">{fmtARS(p ? p.monto : c.honorario)}</div></div>{p ? <span className="badge ok">Pagado el {fmtFecha(p.fecha)}</span> : ym < cur ? <span className="badge bad">Impago</span> : <span className="badge warn">Pendiente</span>}</div>; })}
          {!meses.some(ym => activoEn(c, ym) || pagoDe(c, ym)) && <p className="faint">Sin honorarios registrados.</p>}
        </div></div>
      </div>
    </div>
  </>;
}

/* ---------- Formulario ---------- */
function FormCliente({c, tipoInicial, close}){
  const {D, guardarCliente} = useData(); const {toast, confirmar} = useUI(); const nav = useNavigate();
  const nuevo = !c;
  const base = c || {tipo: tipoInicial || 'mensual', actividad: 'servicios', categoria: 'A', provincia: 'Ciudad Autónoma de Buenos Aires', honorario: ''};
  const [tipo, setTipo] = useState(base.tipo || 'mensual');
  const [cuit, setCuit] = useState(base.cuit || '');
  const [err, setErr] = useState({});
  const [cuitVisto, setCuitVisto] = useState(!!base.cuit);
  const errCuit = validarCuit(cuit);
  const evt = tipo === 'eventual';

  const submit = async f => {
    const e = {};
    if (!f.nombre.value.trim()) e.nombre = 1;
    if (errCuit) e.cuit = 1;
    const dia = evt ? '' : f.iibbDia.value.trim();
    if (dia !== '' && !(+dia >= 1 && +dia <= 31 && Number.isInteger(+dia))) e.iibbDia = 1;
    const email = f.email.value.trim(); if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 1;
    const hon = evt || f.honorario.value.trim() === '' ? 0 : parseMonto(f.honorario.value); if (isNaN(hon) || hon < 0) e.honorario = 1;
    setErr(e); setCuitVisto(true);
    if (Object.keys(e).length) return;
    const datos = {tipo, nombre: f.nombre.value.trim(), cuit: fmtCuit(cuit), rubro: f.rubro.value.trim(), actividad: evt ? (base.actividad || 'servicios') : f.actividad.value, categoria: evt ? (base.categoria || 'A') : f.categoria.value, provincia: f.provincia.value, iibbDia: dia ? +dia : '', iibbFrecuencia: evt ? iibbFrecuencia(base) : f.iibbFrecuencia.value, whatsapp: f.whatsapp.value.trim(), email, honorario: hon, notas: f.notas.value.trim()};
    const dup = D.clientes.find(x => x.cuit.replace(/\D/g, '') === cuit.replace(/\D/g, '') && x.id !== base.id);
    if (dup && !await confirmar(<>Ya hay un cliente con ese CUIT (<b>{dup.nombre}</b>). ¿Querés guardarlo igual?</>, {ok: 'Guardar igual', titulo: 'CUIT repetido'})) return;
    if (nuevo){
      const id = uid();
      await guardarCliente({id, alta: ymOf(hoy()) + '-01', facturacion: {}, pagos: {}, hechos: {}, ...datos});
      toast('Cliente agregado'); close(); nav(`/clientes/${id}`);
    } else {
      // Si pasa de eventual a mensual, los abonos arrancan este mes (sin deudas viejas).
      const extra = esEventual(base) && !evt ? {alta: ymOf(hoy()) + '-01'} : {};
      await guardarCliente({...base, ...datos, ...extra}); toast('Cambios guardados'); close();
    }
  };
  const fld = (k, extra = '') => `field ${err[k] ? 'invalid' : ''} ${extra}`;
  return <ModalForm onSubmit={submit} footer={<><button type="button" className="btn" onClick={close}>Cancelar</button><button className="btn primary"><Icon n="check" /> {nuevo ? 'Agregar cliente' : 'Guardar cambios'}</button></>}>
    <div className={`form-grid ${evt ? 'f-eventual' : ''}`}>
      <label className="field full"><span>Tipo de cliente</span><select value={tipo} onChange={e => setTipo(e.target.value)}><Opts items={[['mensual', 'Mensual: paga un abono todos los meses'], ['eventual', 'Eventual: pide trabajos de vez en cuando']]} /></select>
        {evt && <small>Sin abono, vencimientos ni seguimiento de categoría. Le cargás cada trabajo con su honorario.</small>}</label>
      <label className={fld('nombre', 'full')}><span>Nombre y apellido *</span><input name="nombre" defaultValue={base.nombre} autoComplete="off" /><em className="err">Ingresá el nombre.</em></label>
      <label className={`field ${errCuit && cuitVisto ? 'invalid' : ''} ${!errCuit ? 'valid' : ''}`}><span>CUIT *</span><input value={cuit} onChange={e => { setCuit(fmtCuit(e.target.value)); if (e.target.value.replace(/\D/g, '').length >= 11) setCuitVisto(true); }} onBlur={() => cuit && setCuitVisto(true)} inputMode="numeric" placeholder="20-12345678-9" maxLength={13} autoComplete="off" /><em className="err">{errCuit}</em><small>Se valida el dígito verificador.</small></label>
      <label className="field"><span>Rubro</span><input name="rubro" defaultValue={base.rubro} placeholder="Ej.: Diseño gráfico, Almacén" /></label>
      {!evt && <label className="field"><span>Actividad</span><select name="actividad" defaultValue={base.actividad}><Opts items={[['servicios', 'Servicios'], ['bienes', 'Venta de bienes']]} /></select></label>}
      {!evt && <label className="field"><span>Categoría actual de monotributo</span><select name="categoria" defaultValue={base.categoria}><Opts items={CATS.map(k => [k, 'Categoría ' + k])} /></select></label>}
      <label className="field"><span>Provincia</span><select name="provincia" defaultValue={base.provincia}><Opts items={PROVINCIAS} /></select></label>
      {!evt && <label className={fld('iibbDia')}><span>Día de vencimiento de Ingresos Brutos</span><input name="iibbDia" type="number" min="1" max="31" defaultValue={base.iibbDia} placeholder="Ej.: 15" /><em className="err">Tiene que ser un día entre 1 y 31.</em><small>Depende de la provincia. Dejalo vacío si no corresponde.</small></label>}
      {!evt && <label className="field"><span>Frecuencia de Ingresos Brutos</span><select name="iibbFrecuencia" defaultValue={iibbFrecuencia(base)}><Opts items={IIBB_FRECUENCIAS} /></select><small>En la bimestral se paga el bimestre de los dos meses anteriores.</small></label>}
      <label className="field"><span>WhatsApp</span><input name="whatsapp" type="tel" defaultValue={base.whatsapp} placeholder="Ej.: 11 5555-1234" /><small>Con código de área, sin 0 ni 15.</small></label>
      <label className={fld('email')}><span>Mail</span><input name="email" type="email" defaultValue={base.email} placeholder="nombre@mail.com" /><em className="err">Revisá el mail.</em></label>
      {!evt && <label className={fld('honorario')}><span>Honorario mensual</span><div className="input-money"><input name="honorario" inputMode="decimal" defaultValue={fmtNum(base.honorario)} placeholder="0,00" onBlur={e => { const n = parseMonto(e.target.value); if (!isNaN(n)) e.target.value = fmtNum(n); }} /></div><em className="err">Ingresá un monto válido.</em></label>}
      <label className="field full"><span>Notas</span><textarea name="notas" rows="3" defaultValue={base.notas} placeholder="Cualquier dato que quieras recordar" /></label>
    </div>
  </ModalForm>;
}
export function useFormCliente(){
  const abrir = useFormModal();
  return (c, tipoInicial) => abrir(c ? 'Editar cliente' : 'Nuevo cliente', FormCliente, {c, tipoInicial});
}
