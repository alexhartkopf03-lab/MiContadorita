/* Componentes chicos reutilizables, modales, avisos y confirmaciones. */
import {createContext, useCallback, useContext, useEffect, useRef, useState} from 'react';
import {hueDe, iniciales} from '../lib/utils.js';

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.8c2 .7 3.2 2.5 3.6 5.2"/>',
  chart: '<path d="M3 20h18"/><path d="M6 16v-4"/><path d="M11 16V7"/><path d="M16 16v-6"/><path d="M20 4l-4 3-5-2-5 4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  wallet: '<path d="M20 7V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-1"/><path d="M21 9h-5a3 3 0 0 0 0 6h5z"/>',
  file: '<path d="M14 3H6.5A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13"/>',
  print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>',
  alert: '<path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  wa: '<path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.1z"/><path d="M9 9.5c.3 2.2 2.3 4.2 4.5 4.5l1-1.2 2 .9c-.2 1.2-1.1 1.8-2.3 1.8C10.8 15.5 8.5 13.2 8.5 10.8c0-1.2.6-2.1 1.8-2.3l.9 2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  grid: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M9 10v11M15 10v11M3 15.5h18"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v.01M18 14.5v.01"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M17 6l3 3M14.5 8.5l2.5 2.5"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  database: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5M5 12h11"/>',
};
export function Icon({n, sm, className = '', style}){
  // Los íconos son trazos SVG fijos definidos arriba (no vienen de datos del usuario).
  return <svg className={`i ${sm ? 'sm' : ''} ${className}`} viewBox="0 0 24 24" aria-hidden="true" style={style} dangerouslySetInnerHTML={{__html: ICONS[n] || ''}} />;
}
export const Avatar = ({c, size = ''}) => <span className={`av ${size}`} style={{'--h': hueDe(c.nombre)}} aria-hidden="true">{iniciales(c.nombre)}</span>;
export const CatBadge = ({cat}) => <span className="cat" style={{'--h': 165 + Math.max(0, 'ABCDEFGHIJK'.indexOf(cat)) * 13}}>{cat}</span>;
export const Empty = ({ic, children}) => <div className="empty"><Icon n={ic} /><div>{children}</div></div>;
export function Bar({a, thin}){
  return <div className={`bar ${a.nivel === 'ok' ? '' : a.nivel} ${thin ? 'thin' : ''}`} role="progressbar" aria-valuenow={Math.round(a.pct)} aria-valuemin="0" aria-valuemax="100"><span style={{width: Math.min(100, a.pct).toFixed(1) + '%'}} /></div>;
}
export const Pct = ({a}) => <span className={`pct ${a.nivel}`}>{Math.round(a.pct)}%</span>;
export function Card({title, sub, actions, children, hc, className = '', bodyClass = 'card-body'}){
  return <div className={`card ${className}`} style={hc ? {'--hc': hc} : undefined}>
    {(title || actions) && <div className="card-head"><div>{title && <h2>{title}</h2>}{sub && <p className="small muted">{sub}</p>}</div>{actions}</div>}
    {children !== undefined && <div className={bodyClass}>{children}</div>}
  </div>;
}
export function PassInput({name, placeholder = '', auto = 'off', autoFocus}){
  const [ver, setVer] = useState(false);
  return <div className="pass-wrap"><input type={ver ? 'text' : 'password'} name={name} placeholder={placeholder} autoComplete={auto} spellCheck="false" autoCapitalize="off" autoFocus={autoFocus} />
    <button type="button" onClick={() => setVer(v => !v)} aria-label="Mostrar u ocultar" title="Mostrar u ocultar"><Icon n={ver ? 'eyeoff' : 'eye'} sm /></button></div>;
}
export function Field({label, error, hint, full, className = '', children}){
  return <label className={`field ${error ? 'invalid' : ''} ${full ? 'full' : ''} ${className}`}><span>{label}</span>{children}{error && <em className="err">{error}</em>}{hint && <small>{hint}</small>}</label>;
}
export const Opts = ({items}) => items.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; });

/* ---------- Modales, toasts y confirmaciones ---------- */
const UICtx = createContext(null);
export const useUI = () => useContext(UICtx);

export function UIProvider({children}){
  const [modal, setModal] = useState(null);
  const [toasts, setToasts] = useState([]);
  const onClose = useRef(null);

  const closeModal = useCallback(() => { setModal(null); const f = onClose.current; onClose.current = null; if (f) f(); }, []);
  const openModal = useCallback(m => { onClose.current = null; setModal(m); }, []);
  const toast = useCallback((msg, ic = 'check') => {
    const id = Math.random();
    setToasts(t => [...t, {id, msg, ic}]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 2800);
  }, []);
  const confirmar = useCallback((msg, {ok = 'Confirmar', peligro = false, titulo = '¿Estás segura?'} = {}) => new Promise(res => {
    setModal({title: titulo, size: 'sm', body: <p>{msg}</p>, footer: close => <>
      <button className="btn" onClick={close}>Cancelar</button>
      <button className={`btn ${peligro ? 'danger-solid' : 'primary'}`} onClick={() => { onClose.current = null; setModal(null); res(true); }}>{ok}</button></>});
    onClose.current = () => res(false);
  }), []);

  useEffect(() => {
    if (!modal) return;
    const h = e => { if (e.key === 'Escape') closeModal(); };
    document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h);
  }, [modal, closeModal]);

  return <UICtx.Provider value={{openModal, closeModal, toast, confirmar}}>
    {children}
    {modal && <div className="modal-bg" onMouseDown={e => { if (e.target === e.currentTarget) closeModal(); }}>
      <div className={`modal ${modal.size || ''}`} role="dialog" aria-modal="true" aria-label={modal.title}>
        <div className="modal-h"><h2>{modal.title}</h2><button className="btn ghost icon sm" onClick={closeModal} aria-label="Cerrar"><Icon n="x" /></button></div>
        {modal.raw ? modal.body : <div className="modal-b">{typeof modal.body === 'function' ? modal.body(closeModal) : modal.body}</div>}
        {modal.footer && <div className="modal-f">{typeof modal.footer === 'function' ? modal.footer(closeModal) : modal.footer}</div>}
      </div></div>}
    <div className="toasts">{toasts.map(t => <div className="toast" key={t.id}><Icon n={t.ic} /><span>{t.msg}</span></div>)}</div>
  </UICtx.Provider>;
}

/** Modal con formulario: el contenido es un componente que recibe close(). */
export function useFormModal(){
  const {openModal, closeModal} = useUI();
  return (title, Comp, props = {}, size = '') => openModal({title, size, raw: true, body: <Comp {...props} close={closeModal} />});
}

/** Formulario dentro de un modal: cuerpo con scroll y botones abajo. */
export function ModalForm({onSubmit, children, footer}){
  return <form onSubmit={e => { e.preventDefault(); onSubmit(e.currentTarget); }} noValidate style={{display: 'contents'}}>
    <div className="modal-b">{children}</div><div className="modal-f">{footer}</div></form>;
}
