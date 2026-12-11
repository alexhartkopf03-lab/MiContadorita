import {useEffect, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {useData} from '../data/store.jsx';
import {Icon, Avatar, Empty, PassInput, ModalForm, useUI, useFormModal} from '../components/ui.jsx';
import {fmtFecha, hoy, iso, normal, uid, plural} from '../lib/utils.js';
import {ordenar} from '../lib/negocio.js';
import {cryptoOk, BOV_MINUTOS, DETALLES_SUGERIDOS} from '../lib/boveda.js';

const MASK = '••••••••';
const cuentasDe = (bov, id) => (bov.data && Array.isArray(bov.data[id])) ? bov.data[id] : [];

async function copiar(txt, toast, msg){
  try { await navigator.clipboard.writeText(txt); toast(msg); } catch { toast('No se pudo copiar', 'alert'); }
}

function CeldaClave({cu, i}){
  const {toast} = useUI();
  const [ver, setVer] = useState(false); const t = useRef(null);
  useEffect(() => () => clearTimeout(t.current), []);
  const k = cu.historial[i];
  if (!k) return <span className="faint">{i === 0 ? 'Sin cargar' : 'Sin clave anterior'}</span>;
  const desde = i === 0 ? `Vigente desde el ${fmtFecha(k.fecha)}` : `Usada hasta el ${fmtFecha((cu.historial[0] || k).fecha)}`;
  const toggle = () => { clearTimeout(t.current); setVer(v => { if (!v) t.current = setTimeout(() => setVer(false), 20000); return !v; }); };
  return <div><div className="clave-cell"><span className={`clave-txt ${i ? 'ant' : ''}`}>{ver ? k.clave : MASK}</span>
    <button className="btn ghost sm icon" onClick={toggle} title={ver ? 'Ocultar' : 'Mostrar'} aria-label={ver ? 'Ocultar clave' : 'Mostrar clave'}><Icon n={ver ? 'eyeoff' : 'eye'} sm /></button>
    <button className="btn ghost sm icon" onClick={() => copiar(k.clave, toast, 'Clave copiada')} title="Copiar" aria-label="Copiar clave"><Icon n="copy" sm /></button></div>
    <div className="clave-meta">{desde}</div></div>;
}

function FilaCuenta({c, cu, compacto}){
  const {boveda} = useData(); const {toast, confirmar} = useUI(); const modal = useFormModal();
  const borrar = async () => {
    if (!await confirmar(<>Se va a eliminar la clave <b>{cu.detalle}</b> de {c.nombre}, junto con su clave anterior. Esto no se puede deshacer.</>, {ok: 'Eliminar', peligro: true, titulo: 'Eliminar clave'})) return;
    if (!boveda.abierta) return;
    await boveda.guardar({...boveda.data, [c.id]: cuentasDe(boveda, c.id).filter(x => x.id !== cu.id)}); toast('Clave eliminada');
  };
  const usuario = cu.usuario && <div className="kr-user">Usuario: <b>{cu.usuario}</b> <button className="btn ghost sm icon" onClick={() => copiar(cu.usuario, toast, 'Usuario copiado')} title="Copiar usuario" aria-label="Copiar usuario" style={{width: 26, height: 26}}><Icon n="copy" sm /></button></div>;
  const acciones = <div className="row kr-acc">
    <button className="btn sm" onClick={() => modal('Cambiar clave', ModalCambiar, {c, k: cu.id}, 'sm')}><Icon n="key" sm /> Cambiar</button>
    <button className="btn sm ghost icon" onClick={() => modal('Editar detalle', ModalEditar, {c, k: cu.id}, 'sm')} title="Editar detalle" aria-label="Editar detalle"><Icon n="edit" sm /></button>
    <button className="btn sm ghost icon" onClick={borrar} title="Eliminar clave" aria-label="Eliminar clave" style={{color: 'var(--bad)'}}><Icon n="trash" sm /></button></div>;
  if (compacto) return <div className="kr kr-c"><div><div className="kr-det">{cu.detalle}</div>{usuario}</div><div><CeldaClave cu={cu} i={0} /></div>{acciones}</div>;
  return <div className="kr"><div><div className="kr-det">{cu.detalle}</div>{usuario}</div>
    <div><div className="kr-lab">Actual</div><CeldaClave cu={cu} i={0} /></div>
    <div><div className="kr-lab">Anterior</div><CeldaClave cu={cu} i={1} /></div>{acciones}</div>;
}

const BotonCuit = ({c}) => { const {toast} = useUI(); return <button className="btn ghost sm icon" onClick={() => copiar(c.cuit.replace(/\D/g, ''), toast, 'CUIT copiado')} title="Copiar CUIT" aria-label="Copiar CUIT" style={{width: 26, height: 26}}><Icon n="copy" sm /></button>; };
const Encabezado = ({c}) => <div className="who" style={{marginBottom: 16}}><Avatar c={c} /><div><div className="cli-name">{c.nombre}</div><div className="small muted num">CUIT {c.cuit}</div></div></div>;
const ListaDetalles = () => <datalist id="dl-detalles">{DETALLES_SUGERIDOS.map(d => <option key={d} value={d} />)}</datalist>;
const pie = close => <><button type="button" className="btn" onClick={close}>Cancelar</button><button className="btn primary"><Icon n="check" /> Guardar</button></>;

function ModalAgregar({c, close}){
  const {boveda} = useData(); const {toast} = useUI(); const [err, setErr] = useState({});
  const primera = !cuentasDe(boveda, c.id).length;
  return <ModalForm footer={pie(close)} onSubmit={async f => {
    const det = f.detalle.value.trim(), clave = f.clave.value;
    const e = {detalle: !det, clave: !clave.trim()}; setErr(e); if (e.detalle || e.clave) return;
    if (!boveda.abierta){ close(); return toast('Las claves se bloquearon. Desbloquealas de nuevo.', 'lock'); }
    const lista = [...cuentasDe(boveda, c.id), {id: uid(), detalle: det, usuario: f.usuario.value.trim(), historial: [{clave, fecha: f.fecha.value || iso(hoy())}]}];
    await boveda.guardar({...boveda.data, [c.id]: lista}); close(); toast('Clave guardada');
  }}>
    <Encabezado c={c} />
    <div className="stack" style={{gap: 14}}>
      <label className={`field ${err.detalle ? 'invalid' : ''}`}><span>¿Para qué es esta clave?</span><input name="detalle" list="dl-detalles" defaultValue={primera ? 'Clave fiscal ARCA' : ''} placeholder="Ej.: Rentas Córdoba, Banco Galicia" autoComplete="off" /><em className="err">Contá para qué es la clave.</em><ListaDetalles /></label>
      <label className="field"><span>Usuario (opcional)</span><input name="usuario" placeholder="CUIT, mail o nombre de usuario" autoComplete="off" spellCheck="false" autoCapitalize="off" /><small>Dejalo vacío si se entra con el CUIT.</small></label>
      <label className={`field ${err.clave ? 'invalid' : ''}`}><span>Clave</span><PassInput name="clave" /><em className="err">Ingresá la clave.</em></label>
      <label className="field"><span>Vigente desde</span><input type="date" name="fecha" defaultValue={iso(hoy())} /></label>
    </div>
  </ModalForm>;
}

function ModalCambiar({c, k, close}){
  const {boveda} = useData(); const {toast} = useUI(); const [err, setErr] = useState('');
  const cu = cuentasDe(boveda, c.id).find(x => x.id === k); if (!cu) return null;
  const h = cu.historial;
  return <ModalForm footer={pie(close)} onSubmit={async f => {
    const clave = f.clave.value;
    if (!clave.trim()) return setErr('Ingresá la clave.');
    if (!boveda.abierta){ close(); return toast('Las claves se bloquearon. Desbloquealas de nuevo.', 'lock'); }
    const lista = [...h]; const nueva = {clave, fecha: f.fecha.value || iso(hoy())};
    if (f.corregir && f.corregir.checked) lista[0] = nueva;
    else { if (lista[0] && lista[0].clave === clave) return setErr('Es igual a la clave actual.'); lista.unshift(nueva); }
    const cuentas = cuentasDe(boveda, c.id).map(x => x.id === k ? {...x, historial: lista.slice(0, 2)} : x);
    await boveda.guardar({...boveda.data, [c.id]: cuentas}); close(); toast('Clave guardada');
  }}>
    <Encabezado c={c} />
    <p style={{margin: '-6px 0 14px'}}><span className="badge pri">{cu.detalle}</span></p>
    <div className="stack" style={{gap: 14}}>
      <label className={`field ${err ? 'invalid' : ''}`}><span>Clave nueva</span><PassInput name="clave" /><em className="err">{err}</em></label>
      <label className="field"><span>Fecha del cambio</span><input type="date" name="fecha" defaultValue={iso(hoy())} /></label>
      {h[0] && <><p className="small muted">La clave actual (vigente desde el {fmtFecha(h[0].fecha)}) pasa a ser la anterior{h[1] ? ', y la anterior a esa se borra' : ''}.</p>
        <label className="switch"><input type="checkbox" name="corregir" /> Solo corregir la clave actual (por un error al cargarla)</label></>}
    </div>
  </ModalForm>;
}

function ModalEditar({c, k, close}){
  const {boveda} = useData(); const {toast} = useUI(); const [err, setErr] = useState(false);
  const cu = cuentasDe(boveda, c.id).find(x => x.id === k); if (!cu) return null;
  return <ModalForm footer={pie(close)} onSubmit={async f => {
    const det = f.detalle.value.trim(); setErr(!det); if (!det) return;
    if (!boveda.abierta){ close(); return toast('Las claves se bloquearon. Desbloquealas de nuevo.', 'lock'); }
    const cuentas = cuentasDe(boveda, c.id).map(x => x.id === k ? {...x, detalle: det, usuario: f.usuario.value.trim()} : x);
    await boveda.guardar({...boveda.data, [c.id]: cuentas}); close(); toast('Cambios guardados');
  }}>
    <Encabezado c={c} />
    <div className="stack" style={{gap: 14}}>
      <label className={`field ${err ? 'invalid' : ''}`}><span>¿Para qué es esta clave?</span><input name="detalle" list="dl-detalles" defaultValue={cu.detalle} autoComplete="off" /><em className="err">Contá para qué es la clave.</em><ListaDetalles /></label>
      <label className="field"><span>Usuario (opcional)</span><input name="usuario" defaultValue={cu.usuario || ''} placeholder="CUIT, mail o nombre de usuario" autoComplete="off" spellCheck="false" autoCapitalize="off" /></label>
    </div>
  </ModalForm>;
}

/** Tarjeta de claves en la ficha del cliente. */
export function TarjetaClaves({c}){
  const {boveda} = useData(); const modal = useFormModal();
  let body;
  if (!cryptoOk()) body = <p className="faint">Este navegador no permite guardar claves cifradas.</p>;
  else if (!boveda.existe) body = <><p className="muted small">Guardá las claves de tus clientes de forma cifrada.</p><Link className="btn sm mt12" to="/claves"><Icon n="key" sm /> Configurar claves</Link></>;
  else if (!boveda.abierta) body = <><p className="muted small">Las claves están bloqueadas.</p><Link className="btn sm mt12" to="/claves"><Icon n="unlock" sm /> Desbloquear</Link></>;
  else {
    const cs = cuentasDe(boveda, c.id);
    body = <><div className="small muted">CUIT <b className="num" style={{color: 'var(--text)'}}>{c.cuit}</b> <BotonCuit c={c} /></div>
      {cs.length ? cs.map(cu => <FilaCuenta key={cu.id} c={c} cu={cu} compacto />) : <p className="faint mt8">Todavía no hay claves cargadas.</p>}
      <div className="row mt16"><button className="btn sm primary" onClick={() => modal('Agregar clave', ModalAgregar, {c}, 'sm')}><Icon n="plus" sm /> Agregar clave</button></div></>;
  }
  return <div className="card" style={{'--hc': '#c0397a'}}><div className="card-head"><h2>Claves</h2>{boveda.abierta && <button className="btn ghost sm" onClick={boveda.bloquear}><Icon n="lock" sm /> Bloquear</button>}</div><div className="card-body">{body}</div></div>;
}

function FormMaestra({accion, boton, icono = 'check', grid}){
  const [err, setErr] = useState(''); const [ocupado, setOcupado] = useState(false);
  return <form className={grid ? 'form-grid' : 'stack mt20'} style={grid ? undefined : {gap: 14}} noValidate onSubmit={async e => {
    e.preventDefault(); const f = e.currentTarget; const a = f.p1.value, b = f.p2.value;
    if (a.length < 8) return setErr('Tiene que tener al menos 8 caracteres.');
    if (a !== b) return setErr('Las dos contraseñas no coinciden.');
    setErr(''); setOcupado(true); try { await accion(a); f.reset(); } finally { setOcupado(false); }
  }}>
    <label className={`field ${err ? 'invalid' : ''}`}><span>{grid ? 'Nueva contraseña maestra' : 'Contraseña maestra'}</span><PassInput name="p1" placeholder="Al menos 8 caracteres" auto="new-password" /><em className="err">{err}</em></label>
    <label className="field"><span>Repetila</span><PassInput name="p2" auto="new-password" /></label>
    {!grid && <div className="note warn" style={{textAlign: 'left'}}><Icon n="alert" /><div><b>No la olvides:</b> si la perdés no hay forma de recuperar las claves guardadas (sí podés volver a cargarlas).</div></div>}
    <div className={grid ? 'full' : ''}><button className={`btn ${grid ? '' : 'primary'}`} style={grid ? undefined : {width: '100%'}} disabled={ocupado}><Icon n={icono} /> {ocupado ? 'Procesando…' : boton}</button></div>
  </form>;
}

export default function Claves(){
  const {D, boveda} = useData(); const {toast, confirmar} = useUI(); const modal = useFormModal();
  const [q, setQ] = useState(''); const [err, setErr] = useState(false); const [ocupado, setOcupado] = useState(false);
  const head = <div className="page-head"><div><h1>Claves</h1><p>Las claves de cada cliente: ARCA, Rentas, bancos y lo que necesites. De cada una se guardan las 2 últimas: la actual y la anterior.</p></div>
    {boveda.abierta && <button className="btn" onClick={boveda.bloquear}><Icon n="lock" /> Bloquear</button>}</div>;
  if (!cryptoOk()) return <>{head}<div className="note bad"><Icon n="alert" /><div>Este navegador no permite cifrar datos, así que no se pueden guardar claves. Probá con Chrome, Edge o Firefox actualizados.</div></div></>;
  if (!boveda.existe) return <>{head}<div className="card card-pad"><div className="vault">
    <div className="vault-ic"><Icon n="key" /></div><h2>Creá tu contraseña maestra</h2>
    <p className="muted mt8">Las claves de tus clientes se guardan <b>cifradas</b>: ni Google ni nadie con acceso a la base de datos puede leerlas. Para verlas vas a tener que ingresar esta contraseña, y se vuelven a bloquear solas después de {BOV_MINUTOS} minutos sin uso.</p>
    <FormMaestra accion={async p => { await boveda.crear(p); toast('Contraseña creada'); }} boton="Crear contraseña" />
  </div></div></>;
  if (!boveda.abierta) return <>{head}<div className="card card-pad"><div className="vault">
    <div className="vault-ic"><Icon n="lock" /></div><h2>Las claves están bloqueadas</h2>
    <p className="muted mt8">Ingresá tu contraseña maestra para verlas.</p>
    <form className="stack mt20" style={{gap: 14}} noValidate onSubmit={async e => {
      e.preventDefault(); const p = e.currentTarget.p.value; if (!p) return;
      setOcupado(true); const ok = await boveda.abrir(p); setOcupado(false); setErr(!ok);
    }}>
      <label className={`field ${err ? 'invalid' : ''}`}><span>Contraseña maestra</span><PassInput name="p" auto="current-password" autoFocus /><em className="err">La contraseña no es correcta.</em></label>
      <button className="btn primary" disabled={ocupado}><Icon n="unlock" /> {ocupado ? 'Abriendo…' : 'Desbloquear'}</button>
    </form>
    <p className="small mt20"><a href="#" onClick={async e => {
      e.preventDefault();
      if (!await confirmar(<>Sin la contraseña maestra no hay forma de ver las claves guardadas. Podés <b>borrar todas las claves</b> y crear una contraseña nueva; después vas a tener que cargarlas otra vez. El resto de los datos no se toca.</>, {ok: 'Borrar claves', peligro: true, titulo: 'Olvidé la contraseña'})) return;
      await boveda.olvidar(); toast('Claves borradas');
    }}>¿Te olvidaste la contraseña?</a></p>
  </div></div></>;

  const qq = normal(q);
  const lista = ordenar(D.clientes);
  const total = lista.reduce((n, c) => n + cuentasDe(boveda, c.id).length, 0);
  const tarjetas = [];
  for (const c of lista){
    let cs = cuentasDe(boveda, c.id);
    const coincide = !qq || normal(`${c.nombre} ${c.cuit} ${c.cuit.replace(/\D/g, '')}`).includes(qq);
    if (!coincide){ cs = cs.filter(cu => normal(`${cu.detalle} ${cu.usuario || ''}`).includes(qq)); if (!cs.length) continue; }
    const nTot = cuentasDe(boveda, c.id).length;
    tarjetas.push(<div className="card" key={c.id}><div className="card-head kc-head" style={{paddingBottom: 4}}>
      <div className="who"><Avatar c={c} /><div><Link className="cli-name" to={`/clientes/${c.id}`} style={{color: 'var(--text)'}}>{c.nombre}</Link><div className="cli-sub num">CUIT {c.cuit} <BotonCuit c={c} /></div></div></div>
      <button className={`btn sm ${nTot ? '' : 'primary'}`} onClick={() => modal('Agregar clave', ModalAgregar, {c}, 'sm')}><Icon n="plus" sm /> Agregar clave</button></div>
      <div className="card-body" style={{paddingTop: 4}}>{cs.length ? cs.map(cu => <FilaCuenta key={cu.id} c={c} cu={cu} />) : <p className="faint" style={{padding: '8px 0'}}>Sin claves cargadas.</p>}</div></div>);
  }
  return <>{head}
    <div className="note pri" style={{marginBottom: 18}}><Icon n="unlock" /><div>Desbloqueadas. Se bloquean solas después de {BOV_MINUTOS} minutos sin uso. Las claves no aparecen nunca en los resúmenes ni se muestran sin que toques el ojo.</div></div>
    {lista.length ? <>
      <div className="row" style={{marginBottom: 16}}><div className="search"><Icon n="search" /><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar cliente o clave (ej.: Rentas, banco)" autoComplete="off" /></div><span className="small muted hide-m">{plural(total, 'clave guardada', 'claves guardadas')}</span></div>
      <div className="stack" style={{gap: 16}}>{tarjetas.length ? tarjetas : <div className="card"><Empty ic="search">No encontramos claves con esa búsqueda.</Empty></div>}</div>
    </> : <div className="card"><Empty ic="users">Todavía no hay clientes.</Empty></div>}
    <div className="card mt20"><div className="card-head"><div><h2>Contraseña maestra</h2><p className="small muted">Cambiala cuando quieras. Las claves guardadas se vuelven a cifrar con la nueva.</p></div></div><div className="card-body">
      <FormMaestra grid accion={async p => { await boveda.cambiarMaestra(p); toast('Contraseña maestra cambiada'); }} boton="Cambiar contraseña maestra" />
    </div></div>
  </>;
}
