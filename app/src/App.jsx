import {useEffect, useMemo, useState} from 'react';
import {BrowserRouter, Routes, Route, NavLink, Link, Navigate, useLocation} from 'react-router-dom';
import {onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut} from 'firebase/auth';
import {auth, googleProvider, MODO_LOCAL} from './lib/firebase.js';
import {adaptadorFirestore, adaptadorLocal} from './data/adaptadores.js';
import {DataProvider, useData} from './data/store.jsx';
import {UIProvider, Icon} from './components/ui.jsx';
import Inicio from './pages/Inicio.jsx';
import {Clientes, Ficha} from './pages/Clientes.jsx';
import {Facturacion, FacturacionCliente} from './pages/Facturacion.jsx';
import Vencimientos from './pages/Vencimientos.jsx';
import Honorarios from './pages/Honorarios.jsx';
import Claves from './pages/Claves.jsx';
import Resumen from './pages/Resumen.jsx';
import Config from './pages/Config.jsx';

export const NAV = [
  {r: 'inicio', l: 'Inicio', i: 'home', c: '#3d8a7c'},
  {r: 'clientes', l: 'Clientes', i: 'users', c: '#5b6ee1'},
  {r: 'facturacion', l: 'Facturación', i: 'chart', c: '#2b8fc7'},
  {r: 'vencimientos', l: 'Vencimientos', i: 'calendar', c: '#8a5cd1'},
  {r: 'honorarios', l: 'Honorarios', i: 'wallet', c: '#d0851a'},
  {r: 'claves', l: 'Claves', i: 'key', c: '#c0397a'},
  {r: 'resumen', l: 'Resumen', i: 'file', c: '#e0645a'},
  {r: 'config', l: 'Configuración', i: 'settings', c: '#64748b'},
];

export default function App(){
  return <BrowserRouter>{MODO_LOCAL ? <ConDatos usuario={null} /> : <ConLogin />}</BrowserRouter>;
}

function ConLogin(){
  const [usuario, setUsuario] = useState(undefined);
  useEffect(() => onAuthStateChanged(auth, u => setUsuario(u || null)), []);
  if (usuario === undefined) return <div className="cargando"><div><div className="spin" />Cargando…</div></div>;
  if (!usuario) return <Login />;
  return <ConDatos key={usuario.uid} usuario={usuario} />;
}

function Login(){
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const entrar = async () => {
    setError(''); setCargando(true);
    try { await signInWithPopup(auth, googleProvider); }
    catch (e){
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return signInWithRedirect(auth, googleProvider);
      if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') setError('No se pudo iniciar sesión. Probá de nuevo.');
      console.error(e);
    } finally { setCargando(false); }
  };
  return <div className="login"><div className="card login-card">
    <div className="brand-logo">MC</div>
    <h1>Mi Contadorita</h1>
    <p className="muted mt8">Gestión de tus clientes monotributistas: facturación, vencimientos, honorarios y claves.</p>
    <button className="btn google mt24" onClick={entrar} disabled={cargando}>
      <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
      {cargando ? 'Abriendo Google…' : 'Entrar con Google'}
    </button>
    {error && <p className="small mt12" style={{color: 'var(--bad)'}}>{error}</p>}
    <p className="small faint mt20">Tus datos se guardan en tu cuenta y solo vos podés verlos.</p>
  </div></div>;
}

function ConDatos({usuario}){
  const adaptador = useMemo(() => usuario ? adaptadorFirestore(usuario.uid) : adaptadorLocal(), [usuario]);
  return <DataProvider adaptador={adaptador}><UIProvider><Shell usuario={usuario} /></UIProvider></DataProvider>;
}

function Shell({usuario}){
  const {D, listo, error, pendiente} = useData();
  const loc = useLocation();
  const p = loc.pathname.split('/')[1] || 'inicio';
  const sec = (NAV.find(n => n.r === p) || NAV[0]);
  useEffect(() => { document.documentElement.style.setProperty('--sec', sec.c); document.title = sec.l + ' · Mi Contadorita'; }, [sec]);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  const k = D.config.contadora;
  const salir = async () => { await signOut(auth); };

  return <>
    {MODO_LOCAL && <div className="modo-local no-print">Modo local de prueba: los datos se guardan solo en este navegador (Firebase no está configurado).</div>}
    <aside className="sidebar">
      <div className="brand"><div className="brand-logo">MC</div><div><div className="brand-name">Mi Contadorita</div><div className="brand-sub">Gestión de monotributistas</div></div></div>
      <nav className="nav">{NAV.map(n => <NavLink key={n.r} to={`/${n.r}`} className={() => p === n.r ? 'active' : ''} style={{'--c': n.c}}><span className="ni"><Icon n={n.i} /></span><span>{n.l}</span></NavLink>)}</nav>
      <div className="side-foot">
        {usuario && <div className="user">{usuario.photoURL && <img src={usuario.photoURL} alt="" referrerPolicy="no-referrer" />}<div style={{minWidth: 0}}><div className="who" style={{overflow: 'hidden', textOverflow: 'ellipsis'}}>{k.nombre || usuario.displayName || usuario.email}</div><button className="linkbtn" onClick={salir}>Cerrar sesión</button></div></div>}
        <div>{D.clientes.length} {D.clientes.length === 1 ? 'cliente' : 'clientes'}{!MODO_LOCAL && <> · <span className={`sync ${pendiente ? 'off' : ''}`} title={pendiente ? 'Hay cambios esperando conexión' : 'Todo guardado en la nube'}><i />{pendiente ? 'Guardando…' : 'Guardado'}</span></>}</div>
      </div>
    </aside>
    <header className="topbar">
      <div className="brand"><div className="brand-logo">MC</div><div className="brand-name">Mi Contadorita</div></div>
      <div className="spacer" />
      {['resumen', 'claves', 'config'].map(r => { const n = NAV.find(x => x.r === r); return <Link key={r} className={`tb ${p === r ? 'active' : ''}`} to={`/${r}`} style={{'--c': n.c}} title={n.l} aria-label={n.l}><Icon n={n.i} /></Link>; })}
    </header>
    <main className="main"><div className="wrap">
      {error && <div className="note bad" style={{marginBottom: 18}}><Icon n="alert" /><div>No se pudo acceder a tus datos ({error.code || 'error'}). Revisá tu conexión o recargá la página.</div></div>}
      {!listo ? <div className="cargando"><div><div className="spin" />Cargando tus datos…</div></div> :
      <Routes>
        <Route path="/" element={<Navigate to="/inicio" replace />} />
        <Route path="/inicio" element={<Inicio />} />
        <Route path="/clientes" element={<Clientes />} />
        <Route path="/clientes/:id" element={<Ficha />} />
        <Route path="/facturacion" element={<Facturacion />} />
        <Route path="/facturacion/:id" element={<FacturacionCliente />} />
        <Route path="/vencimientos" element={<Vencimientos />} />
        <Route path="/honorarios" element={<Honorarios />} />
        <Route path="/claves" element={<Claves />} />
        <Route path="/resumen" element={<Resumen />} />
        <Route path="/resumen/:id" element={<Resumen />} />
        <Route path="/config" element={<Config usuario={usuario} salir={salir} />} />
        <Route path="*" element={<Navigate to="/inicio" replace />} />
      </Routes>}
    </div></main>
    <nav className="bottomnav">{NAV.slice(0, 5).map(n => <Link key={n.r} to={`/${n.r}`} className={p === n.r ? 'active' : ''} style={{'--c': n.c}}><Icon n={n.i} /><span>{n.l}</span></Link>)}</nav>
  </>;
}
