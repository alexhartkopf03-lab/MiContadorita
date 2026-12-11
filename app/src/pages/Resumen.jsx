import {Link, useNavigate, useParams} from 'react-router-dom';
import {useData} from '../data/store.jsx';
import {Icon, Bar, Pct, Empty} from '../components/ui.jsx';
import {mensajeCliente} from '../components/comunes.jsx';
import {fmtARS, fmtFecha, hoy, ymOf, addDays, ymLabel, relDia} from '../lib/utils.js';
import {mensuales, getCliente, esEventual, analizar, analizarRecat, vencRango, vencidos, proximaRecat, TIPOS} from '../lib/negocio.js';

export default function Resumen(){
  const {id} = useParams(); const {D} = useData(); const nav = useNavigate();
  const lista = mensuales(D);
  if (!lista.length) return <><div className="page-head"><div><h1>Resumen mensual</h1></div></div><div className="card"><Empty ic="file">Cargá un cliente mensual para generar su resumen.</Empty></div></>;
  const c0 = getCliente(D, id); const c = c0 && !esEventual(c0) ? c0 : lista[0];
  const a = analizar(D, c); const t = hoy(); const cur = ymOf(t); const cfg = D.config.contadora;
  const prox = vencRango(D, t, addDays(t, 60)).filter(v => v.c.id === c.id && !v.hecho).slice(0, 6);
  const pend = vencidos(D).filter(v => v.c.id === c.id);
  const mitad = Math.ceil(a.meses.length / 2);
  const r = analizarRecat(D, c); const falta = r.abiertos + r.sinCargar;
  const Tabla = ({arr}) => <table className="doc-table"><tbody>{arr.map(m => <tr key={m.ym}><td style={{textTransform: 'capitalize'}}>{ymLabel(m.ym)}</td><td className="r num">{m.v === undefined ? <span className="faint">sin datos</span> : fmtARS(m.v)}</td></tr>)}</tbody></table>;
  return <>
    <div className="page-head no-print"><div><h1>Resumen mensual</h1><p>Listo para imprimir o guardar como PDF y mandárselo al cliente.</p></div>
      <div className="row"><div style={{minWidth: 220}}><select value={c.id} onChange={e => nav(`/resumen/${e.target.value}`)} aria-label="Elegir cliente">{lista.map(x => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select></div><button className="btn primary" onClick={() => window.print()}><Icon n="print" /> Imprimir / PDF</button></div></div>
    {!cfg.nombre && <div className="note pri no-print" style={{marginBottom: 20}}><Icon n="user" /><div>Tus datos todavía no están cargados, así que el pie del resumen queda vacío. <Link to="/config">Completalos en Configuración</Link>.</div></div>}
    <p className="small muted no-print" style={{marginBottom: 14}}>Consejo: en la ventana de impresión elegí <b>“Guardar como PDF”</b> como destino para generar el archivo.</p>
    <article className="doc">
      <header className="doc-head">
        <div><div className="doc-kicker">Resumen mensual de monotributo</div><h1>{ymLabel(cur)}</h1><div className="small muted">Emitido el {fmtFecha(t)}</div></div>
        <div className="doc-brand">{cfg.nombre ? <b>{cfg.nombre}</b> : <b className="faint no-print">Tu nombre</b>}{cfg.matricula && <>{cfg.matricula}<br /></>}Contadora Pública</div>
      </header>
      <section className="doc-sec"><h2>Datos del cliente</h2><div className="doc-grid">
        <div><div className="k">Nombre</div><div className="v">{c.nombre}</div></div>
        <div><div className="k">CUIT</div><div className="v num">{c.cuit}</div></div>
        <div><div className="k">Actividad</div><div className="v">{c.actividad === 'bienes' ? 'Venta de bienes' : 'Servicios'}{c.rubro && ' · ' + c.rubro}</div></div>
        <div><div className="k">Provincia</div><div className="v">{c.provincia || '—'}</div></div>
        <div><div className="k">Categoría actual</div><div className="v">Categoría {c.categoria}</div></div>
        <div><div className="k">Próxima recategorización</div><div className="v" style={{textTransform: 'capitalize'}}>{proximaRecat(D)}</div></div>
      </div></section>
      <section className="doc-sec"><h2>Situación frente al tope de tu categoría</h2>
        <div className="doc-stats">
          <div className="doc-stat"><div className="k">Facturado últimos 12 meses</div><div className="v">{fmtARS(a.total)}</div></div>
          <div className="doc-stat"><div className="k">Tope categoría {c.categoria}</div><div className="v">{fmtARS(a.tope)}</div></div>
          <div className="doc-stat"><div className="k">{a.total > a.tope ? 'Excedido' : 'Margen hasta el tope'}</div><div className="v" style={{color: `var(--${a.nivel === 'ok' ? 'ok' : a.nivel})`}}>{fmtARS(a.total > a.tope ? a.total - a.tope : a.margen)}</div></div>
        </div>
        <div className="mt16"><Bar a={a} /><div className="bar-meta"><span>Usaste el <Pct a={a} /> del tope</span><span style={{textTransform: 'capitalize'}}>{ymLabel(a.desde)} – {ymLabel(a.hasta)}</span></div></div>
        <p className="mt12" style={{fontSize: 14}}>{mensajeCliente(D, a)}</p>
        <p className="mt12" style={{fontSize: 14}}>Para la recategorización de {r.label} se toma lo facturado de {ymLabel(r.desde)} a {ymLabel(r.hasta)}: <b>{fmtARS(r.total)}</b>{falta > 0 && ` hasta ahora (${falta === 1 ? 'falta 1 mes' : `faltan ${falta} meses`})`}. {{mantiene: `Con ese monto mantenés la categoría ${c.categoria}.`, sube: `Con ese monto corresponde pasar a la categoría ${r.sugerida}.`, baja: `Con ese monto podés bajar a la categoría ${r.sugerida}.`, exclusion: 'Ese monto supera el tope máximo del monotributo.'}[r.estado]}</p>
      </section>
      <section className="doc-sec"><h2>Facturación de los últimos 12 meses</h2><div className="doc-meses"><Tabla arr={a.meses.slice(0, mitad)} /><Tabla arr={a.meses.slice(mitad)} /></div></section>
      <section className="doc-sec"><h2>Próximos vencimientos</h2>
        {pend.length || prox.length ? <table className="doc-table"><thead><tr><th>Fecha</th><th>Concepto</th><th className="r">Estado</th></tr></thead><tbody>
          {[...pend, ...prox].map(v => <tr key={v.key}><td className="num">{fmtFecha(v.fecha)}</td><td>{TIPOS[v.tipo].label}{v.detalle && ` (${v.detalle})`}</td><td className="r">{v.fecha < t ? <span style={{color: 'var(--bad)'}}>Vencido</span> : relDia(v.fecha)}</td></tr>)}</tbody></table>
          : <p className="muted">No hay vencimientos en los próximos 60 días.</p>}
      </section>
      <footer className="doc-foot">
        <div>{cfg.nombre && <><b>{cfg.nombre}</b><br /></>}Contadora Pública{cfg.matricula && ' · ' + cfg.matricula}<br />
          {[cfg.telefono && 'Tel./WhatsApp: ' + cfg.telefono, cfg.email].filter(Boolean).join(' · ') || <span className="no-print faint">Completá tus datos de contacto en Configuración</span>}<br /><span className="small">Ante cualquier duda, escribime.</span></div>
        <div className="firma"><div className="linea">{cfg.nombre || 'Firma'}</div></div>
      </footer>
    </article>
  </>;
}
