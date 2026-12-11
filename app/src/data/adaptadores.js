/* Dónde se guardan los datos. Los dos adaptadores tienen la misma forma:
   - firestore: usuarios/{uid}/clientes/{id}, usuarios/{uid}/trabajos/{id},
                usuarios/{uid}/ajustes/config y usuarios/{uid}/ajustes/boveda
   - local: todo en localStorage (modo de prueba sin Firebase) */
import {
  collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch, deleteField, FieldPath,
} from 'firebase/firestore';
import {db} from '../lib/firebase.js';

const sinId = ({id, ...resto}) => resto;

export function adaptadorFirestore(uid){
  const base = doc(db, 'usuarios', uid);
  const colClientes = collection(base, 'clientes');
  const colTrabajos = collection(base, 'trabajos');
  const refConfig = doc(base, 'ajustes', 'config');
  const refBoveda = doc(base, 'ajustes', 'boveda');
  let ultimo = {clientes: [], trabajos: []};
  let onError = () => {};
  const ok = p => p.catch(e => onError(e));

  async function enLotes(ops){
    for (let i = 0; i < ops.length; i += 400){
      const b = writeBatch(db); ops.slice(i, i + 400).forEach(op => op(b)); await b.commit();
    }
  }

  return {
    tipo: 'firestore',
    subscribe(emit, err){
      onError = err;
      const pend = new Set(['clientes', 'trabajos', 'config', 'boveda']);
      const listo = k => { pend.delete(k); return pend.size === 0; };
      const unsubs = [
        onSnapshot(colClientes, {includeMetadataChanges: true}, s => { ultimo.clientes = s.docs.map(d => ({id: d.id, ...d.data()})); emit({clientes: ultimo.clientes, listo: listo('clientes'), pendiente: s.metadata.hasPendingWrites}); }, err),
        onSnapshot(colTrabajos, s => { ultimo.trabajos = s.docs.map(d => ({id: d.id, ...d.data()})); emit({trabajos: ultimo.trabajos, listo: listo('trabajos')}); }, err),
        onSnapshot(refConfig, s => emit({config: s.exists() ? s.data() : null, listo: listo('config')}), err),
        onSnapshot(refBoveda, s => emit({boveda: s.exists() && s.data().ct ? s.data() : null, listo: listo('boveda')}), err),
      ];
      return () => unsubs.forEach(u => u());
    },
    setCliente: c => ok(setDoc(doc(colClientes, c.id), sinId(c))),
    // Cambia (o borra, si value es undefined) un dato dentro de un mapa del cliente: facturacion, pagos o hechos.
    setCampo: (id, mapa, clave, value) => ok(updateDoc(doc(colClientes, id), new FieldPath(mapa, clave), value === undefined ? deleteField() : value)),
    deleteCliente: id => ok(deleteDoc(doc(colClientes, id))),
    setTrabajo: t => ok(setDoc(doc(colTrabajos, t.id), sinId(t))),
    deleteTrabajo: id => ok(deleteDoc(doc(colTrabajos, id))),
    deleteTrabajos: ids => ok(enLotes(ids.map(id => b => b.delete(doc(colTrabajos, id))))),
    setConfig: cfg => ok(setDoc(refConfig, cfg)),
    setBoveda: b => ok(b ? setDoc(refBoveda, b) : deleteDoc(refBoveda)),
    borrarTodo: () => ok(enLotes([
      ...ultimo.clientes.map(c => b => b.delete(doc(colClientes, c.id))),
      ...ultimo.trabajos.map(t => b => b.delete(doc(colTrabajos, t.id))),
      b => b.delete(refBoveda),
    ])),
    importar: datos => ok(enLotes([
      ...ultimo.clientes.map(c => b => b.delete(doc(colClientes, c.id))),
      ...ultimo.trabajos.map(t => b => b.delete(doc(colTrabajos, t.id))),
      ...datos.clientes.map(c => b => b.set(doc(colClientes, c.id), sinId(c))),
      ...datos.trabajos.map(t => b => b.set(doc(colTrabajos, t.id), sinId(t))),
      b => b.set(refConfig, datos.config),
      b => datos.boveda ? b.set(refBoveda, datos.boveda) : b.delete(refBoveda),
    ])),
  };
}

const LS_KEY = 'micontadorita.app.v1';
export function adaptadorLocal(){
  const leer = () => { try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; } };
  let st = {clientes: [], trabajos: [], config: null, boveda: null, ...leer()};
  let emit = () => {};
  const commit = () => {
    try { localStorage.setItem(LS_KEY, JSON.stringify(st)); } catch {}
    emit({...st, listo: true});
    return Promise.resolve();
  };
  const onStorage = e => { if (e.key === LS_KEY){ st = {clientes: [], trabajos: [], config: null, boveda: null, ...leer()}; emit({...st, listo: true}); } };
  return {
    tipo: 'local',
    subscribe(e){ emit = e; window.addEventListener('storage', onStorage); emit({...st, listo: true}); return () => window.removeEventListener('storage', onStorage); },
    setCliente: c => { st.clientes = [...st.clientes.filter(x => x.id !== c.id), c]; return commit(); },
    setCampo: (id, mapa, clave, value) => {
      st.clientes = st.clientes.map(c => {
        if (c.id !== id) return c;
        const m = {...(c[mapa] || {})}; if (value === undefined) delete m[clave]; else m[clave] = value;
        return {...c, [mapa]: m};
      });
      return commit();
    },
    deleteCliente: id => { st.clientes = st.clientes.filter(c => c.id !== id); return commit(); },
    setTrabajo: t => { st.trabajos = [...st.trabajos.filter(x => x.id !== t.id), t]; return commit(); },
    deleteTrabajo: id => { st.trabajos = st.trabajos.filter(t => t.id !== id); return commit(); },
    deleteTrabajos: ids => { const s = new Set(ids); st.trabajos = st.trabajos.filter(t => !s.has(t.id)); return commit(); },
    setConfig: cfg => { st.config = cfg; return commit(); },
    setBoveda: b => { st.boveda = b; return commit(); },
    borrarTodo: () => { st = {...st, clientes: [], trabajos: [], boveda: null}; return commit(); },
    importar: d => { st = {clientes: d.clientes, trabajos: d.trabajos, config: d.config, boveda: d.boveda || null}; return commit(); },
  };
}
