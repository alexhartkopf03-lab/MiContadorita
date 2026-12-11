import {useRef, useState} from 'react';
import {useData} from '../data/store.jsx';
import {Icon, Card, useUI} from '../components/ui.jsx';
import {fmtARS, fmtNum, parseMonto, hoy, ymOf, addYM, mesNombre, llenar, iso, plural} from '../lib/utils.js';
import {defaultConfig} from '../lib/negocio.js';
import {MODO_LOCAL} from '../lib/firebase.js';
import {generarEjemplos} from '../data/ejemplos.js';
import {TOPES_VIGENCIA} from '../lib/utils.js';

export default function Config({usuario, salir}){
  const {D, guardarConfig, borrarTodo, exportar, importar} = useData(); const {toast, confirmar} = useUI();
  const cfg = D.config; const k = cfg.contadora;
  const archivo = useRef(null);
  const [tpl, setTpl] = useState(cfg.plantillas);
  const ej = {nombre: 'Juan', mes: mesNombre(ymOf(hoy())), monto: fmtARS(60000), contadora: k.nombre || 'vos'};

  const enviar = fn => e => { e.preventDefault(); const r = fn(e.currentTarget); if (r) toast(r); };
  const descargar = () => {
    const blob = new Blob([JSON.stringify(exportar(), null, 2)], {type: 'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `micontadorita-respaldo-${iso(hoy())}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Respaldo descargado');
  };
  const subir = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let d; try { d = JSON.parse(await f.text()); } catch { return toast('Ese archivo no es un respaldo válido', 'alert'); }
    if (!d || d.app !== 'mi-contadorita'){ return toast('Ese archivo no es un respaldo de esta versión de la app', 'alert'); }
    if (!await confirmar(<>Se van a <b>reemplazar todos tus datos</b> por los del respaldo del {d.exportado ? d.exportado.split('-').reverse().join('/') : 'archivo'} ({plural(d.clientes.length, "cliente", "clientes")}). Esto no se puede deshacer.</>, {ok: 'Reemplazar', peligro: true, titulo: 'Importar respaldo'})) return;
    try { await importar(d); toast('Respaldo importado'); } catch { toast('No se pudo importar el respaldo', 'alert'); }
  };
  const cargarEjemplos = async () => {
    const actual = exportar(); const ejs = generarEjemplos();
    await importar({...actual, clientes: [...actual.clientes, ...ejs.clientes], trabajos: [...actual.trabajos, ...ejs.trabajos]});
    toast('Ejemplos cargados');
  };

  return <>
    <div className="page-head"><div><h1>Configuración</h1><p>Tus datos, los topes de las categorías, los mensajes y los respaldos.</p></div></div>
    <div className="stack">
      <Card title="Tus datos" sub="Aparecen en el resumen que les mandás a los clientes.">
        <form className="form-grid" onSubmit={enviar(f => { guardarConfig({contadora: {nombre: f.nombre.value.trim(), matricula: f.matricula.value.trim(), telefono: f.telefono.value.trim(), email: f.email.value.trim()}}); return 'Tus datos se guardaron'; })}>
          <label className="field"><span>Nombre y apellido</span><input name="nombre" defaultValue={k.nombre} placeholder="Ej.: Cra. María Pérez" /></label>
          <label className="field"><span>Matrícula</span><input name="matricula" defaultValue={k.matricula} placeholder="Ej.: T° 123 F° 45 CPCECABA" /></label>
          <label className="field"><span>Teléfono / WhatsApp</span><input name="telefono" type="tel" defaultValue={k.telefono} placeholder="Ej.: 11 5555-1234" /></label>
          <label className="field"><span>Mail</span><input name="email" type="email" defaultValue={k.email} placeholder="nombre@mail.com" /></label>
          <div className="full"><button className="btn primary"><Icon n="check" /> Guardar mis datos</button></div>
        </form>
      </Card>

      <Card title="Topes de facturación por categoría" sub="Ingresos brutos anuales máximos de cada categoría.">
        <div className="note info" style={{marginBottom: 18}}><Icon n="info" /><div>Recordá actualizar esta tabla cada vez que ARCA publique los valores nuevos (dos veces por año).</div></div>
        <form key={JSON.stringify(cfg.topes) + cfg.topesVigencia} onSubmit={enviar(f => {
          const nuevos = []; let prev = 0;
          for (const t of cfg.topes){
            const n = parseMonto(f['tope_' + t.cat].value);
            if (isNaN(n) || n <= 0){ toast(`Revisá el tope de la categoría ${t.cat}`, 'alert'); return; }
            if (n <= prev){ toast(`El tope de la categoría ${t.cat} tiene que ser mayor que el anterior`, 'alert'); return; }
            prev = n; nuevos.push({cat: t.cat, tope: n});
          }
          guardarConfig({topes: nuevos, topesVigencia: f.vigencia.value.trim()}); return 'Topes actualizados';
        })}>
          <div className="meses">{cfg.topes.map(t => <label className="field" key={t.cat}><span>Categoría {t.cat}</span><div className="input-money"><input name={'tope_' + t.cat} inputMode="decimal" defaultValue={fmtNum(t.tope)} /></div></label>)}
            <label className="field"><span>Vigentes desde</span><input name="vigencia" defaultValue={cfg.topesVigencia} placeholder="Ej.: agosto 2026" /></label></div>
          <div className="row mt20"><button className="btn primary"><Icon n="check" /> Guardar topes</button>
            <button type="button" className="btn ghost" onClick={async () => { if (!await confirmar(`Se van a reemplazar los topes actuales por la tabla de ARCA vigente desde el ${TOPES_VIGENCIA}.`, {ok: 'Reemplazar', titulo: 'Restaurar tabla de ARCA'})) return; const d = defaultConfig(); guardarConfig({topes: d.topes, topesVigencia: d.topesVigencia}); toast('Tabla de ARCA restaurada'); }}>Restaurar la tabla oficial de ARCA</button></div>
        </form>
      </Card>

      <Card title="Vencimientos" sub="El pago del monotributo vence el día 20. El día de Ingresos Brutos se configura en cada cliente.">
        <form className="form-grid" onSubmit={enviar(f => { const d = +f.diaRecat.value; if (!(d >= 1 && d <= 31)){ toast('El día tiene que estar entre 1 y 31', 'alert'); return; } guardarConfig({diaRecat: d}); return 'Guardado'; })}>
          <label className="field"><span>Día de vencimiento de la recategorización (febrero y agosto)</span><input name="diaRecat" type="number" min="1" max="31" defaultValue={cfg.diaRecat} key={cfg.diaRecat} /><small>Hoy ARCA la fija hasta el día 5. Cambialo si modifica el calendario.</small></label>
          <div className="full"><button className="btn primary"><Icon n="check" /> Guardar</button></div>
        </form>
      </Card>

      <Card title="Mensajes de WhatsApp" sub={<>Podés usar <b>{'{nombre}'}</b>, <b>{'{mes}'}</b>, <b>{'{monto}'}</b> y <b>{'{contadora}'}</b>: se reemplazan solos.</>}>
        <form className="stack" style={{gap: 16}} onSubmit={enviar(() => { guardarConfig({plantillas: {honorario: tpl.honorario.trim(), documentacion: tpl.documentacion.trim()}}); return 'Mensajes guardados'; })}>
          <label className="field"><span>Recordatorio de honorarios</span><textarea rows="3" value={tpl.honorario} onChange={e => setTpl({...tpl, honorario: e.target.value})} /><small>Vista previa: {llenar(tpl.honorario, ej)}</small></label>
          <label className="field"><span>Pedido de facturación</span><textarea rows="3" value={tpl.documentacion} onChange={e => setTpl({...tpl, documentacion: e.target.value})} /><small>Vista previa: {llenar(tpl.documentacion, {...ej, mes: mesNombre(addYM(ymOf(hoy()), -1))})}</small></label>
          <div className="row"><button className="btn primary"><Icon n="check" /> Guardar mensajes</button><button type="button" className="btn ghost" onClick={() => { const p = defaultConfig().plantillas; setTpl(p); guardarConfig({plantillas: p}); toast('Mensajes restaurados'); }}>Restaurar los originales</button></div>
        </form>
      </Card>

      <Card title="Respaldo de datos" sub={MODO_LOCAL ? 'En modo local los datos quedan solo en este navegador: exportá un respaldo seguido.' : 'Tus datos se guardan en la nube y se sincronizan entre tus dispositivos. Igual podés descargar una copia cuando quieras. Las claves viajan cifradas dentro del respaldo.'}>
        <div className="row"><button className="btn primary" onClick={descargar}><Icon n="download" /> Descargar respaldo</button><button className="btn" onClick={() => archivo.current.click()}><Icon n="upload" /> Importar respaldo</button></div>
        <input ref={archivo} type="file" accept="application/json,.json" hidden onChange={subir} />
      </Card>

      {usuario && <Card title="Tu cuenta" sub="Entrás con tu cuenta de Google. Solo vos podés ver tus datos.">
        <div className="row"><div className="who">{usuario.photoURL && <img src={usuario.photoURL} alt="" referrerPolicy="no-referrer" style={{width: 38, height: 38, borderRadius: '50%'}} />}<div><div className="cli-name">{usuario.displayName}</div><div className="small muted">{usuario.email}</div></div></div>
          <div className="spacer" /><button className="btn" onClick={salir}><Icon n="logout" /> Cerrar sesión</button></div>
      </Card>}

      <Card title="Borrar datos" sub="Para empezar de cero. Tu configuración se mantiene.">
        <div className="row">
          {MODO_LOCAL && <button className="btn" onClick={cargarEjemplos}><Icon n="database" /> Cargar clientes de ejemplo</button>}
          <div className="spacer" />
          <button className="btn ghost danger" onClick={async () => {
            if (!await confirmar(<>Se van a borrar <b>todos</b> los clientes, la facturación, los vencimientos, los honorarios, los trabajos y las claves. Te recomendamos descargar un respaldo antes. Esto no se puede deshacer.</>, {ok: 'Borrar todo', peligro: true})) return;
            await borrarTodo(); toast('Datos borrados');
          }}>Borrar todos los datos</button>
        </div>
      </Card>
    </div>
  </>;
}
