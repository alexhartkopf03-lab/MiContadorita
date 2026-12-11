/* Estado de la app: datos sincronizados + acciones + bóveda de claves en memoria. */
import {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {normalizarConfig, normalizarCliente, defaultConfig} from '../lib/negocio.js';
import {abrirBoveda, crearBoveda, recifrar, sanearDatos, BOV_MINUTOS} from '../lib/boveda.js';
import {hoyIso} from '../lib/negocio.js';

const Ctx = createContext(null);
export const useData = () => useContext(Ctx);

export function DataProvider({adaptador, children}){
  const [raw, setRaw] = useState({clientes: [], trabajos: [], config: null, boveda: null});
  const [listo, setListo] = useState(false);
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState(null);
  const [bov, setBov] = useState(null); // {key, data} mientras está desbloqueada
  const bovRef = useRef(null); bovRef.current = bov;
  const rawRef = useRef(raw); rawRef.current = raw;

  useEffect(() => {
    const un = adaptador.subscribe(p => {
      setRaw(r => {
        const n = {...r};
        for (const k of ['clientes', 'trabajos', 'config', 'boveda']) if (k in p) n[k] = p[k];
        return n;
      });
      if (p.listo) setListo(true);
      if ('pendiente' in p) setPendiente(p.pendiente);
    }, e => { console.error(e); setError(e); });
    return un;
  }, [adaptador]);

  // Si la bóveda cambió en otro dispositivo (otra contraseña maestra) o se borró, se bloquea acá.
  useEffect(() => {
    if (bov && (!raw.boveda || raw.boveda.salt !== bov.salt)) setBov(null);
  }, [raw.boveda, bov]);

  // Bloqueo automático por inactividad
  const timer = useRef(null);
  const tocar = useCallback(() => {
    clearTimeout(timer.current);
    if (bovRef.current) timer.current = setTimeout(() => setBov(null), BOV_MINUTOS * 60000);
  }, []);
  useEffect(() => {
    if (!bov) return;
    tocar();
    const h = () => tocar();
    document.addEventListener('pointerdown', h); document.addEventListener('keydown', h);
    return () => { document.removeEventListener('pointerdown', h); document.removeEventListener('keydown', h); clearTimeout(timer.current); };
  }, [bov, tocar]);

  const D = useMemo(() => ({
    config: normalizarConfig(raw.config),
    clientes: raw.clientes.map(normalizarCliente),
    trabajos: raw.trabajos,
  }), [raw.clientes, raw.trabajos, raw.config]);

  const a = adaptador;
  const acciones = useMemo(() => ({
    guardarCliente: c => a.setCliente(c),
    setFacturado: (id, ym, v) => a.setCampo(id, 'facturacion', ym, v),
    setPago: (id, ym, p) => a.setCampo(id, 'pagos', ym, p),
    setHecho: (id, hk, f) => a.setCampo(id, 'hechos', hk, f),
    async borrarCliente(id){
      const ts = rawRef.current.trabajos.filter(t => t.clienteId === id).map(t => t.id);
      if (ts.length) a.deleteTrabajos(ts);
      const b = bovRef.current;
      if (b && b.data[id]){ const data = {...b.data}; delete data[id]; await guardarClavesInt(data); }
      return a.deleteCliente(id);
    },
    guardarTrabajo: t => a.setTrabajo(t),
    borrarTrabajo: id => a.deleteTrabajo(id),
    guardarConfig: parcial => a.setConfig({...normalizarConfig(rawRef.current.config), ...parcial}),
    borrarTodo: () => { setBov(null); return a.borrarTodo(); },
    exportar(){
      const r = rawRef.current;
      return {app: 'mi-contadorita', version: 2, exportado: hoyIso(), config: normalizarConfig(r.config), clientes: r.clientes, trabajos: r.trabajos, boveda: r.boveda};
    },
    importar(d){
      if (!d || d.app !== 'mi-contadorita' || !Array.isArray(d.clientes)) throw new Error('formato');
      setBov(null);
      return a.importar({config: normalizarConfig(d.config), clientes: d.clientes, trabajos: d.trabajos || [], boveda: d.boveda || null});
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [a]);

  /* ---------- Bóveda ---------- */
  async function guardarClavesInt(data){
    const b = bovRef.current; if (!b) return false;
    const doc = await recifrar(rawRef.current.boveda, b.key, data);
    setBov({...b, data}); await a.setBoveda(doc); return true;
  }
  const boveda = {
    existe: !!raw.boveda,
    abierta: !!bov,
    data: bov ? bov.data : null,
    async crear(pass){
      const {key, doc} = await crearBoveda(pass, {});
      await a.setBoveda(doc); setBov({key, data: {}, salt: doc.salt});
    },
    async abrir(pass){
      const doc = rawRef.current.boveda; if (!doc) return false;
      const r = await abrirBoveda(doc, pass); if (!r) return false;
      const ids = new Set(rawRef.current.clientes.map(c => c.id));
      const cambio = sanearDatos(r.data, ids);
      setBov({key: r.key, data: r.data, salt: doc.salt});
      if (cambio) a.setBoveda(await recifrar(doc, r.key, r.data));
      return true;
    },
    bloquear: () => setBov(null),
    guardar: data => guardarClavesInt(data),
    async cambiarMaestra(pass){
      const b = bovRef.current; if (!b) return false;
      const {key, doc} = await crearBoveda(pass, b.data);
      await a.setBoveda(doc); setBov({key, data: b.data, salt: doc.salt}); return true;
    },
    olvidar: () => { setBov(null); return a.setBoveda(null); },
  };

  const value = {D, listo, pendiente, error, tipo: adaptador.tipo, ...acciones, boveda};
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export {defaultConfig};
