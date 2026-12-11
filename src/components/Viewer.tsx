import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Shot } from '../data/projects';
import { getImage, largest } from '../lib/images';

type Ctx = {
  register: (shot: Shot) => void;
  open: (shot: Shot, trigger: HTMLElement) => void;
};

const ViewerContext = createContext<Ctx | null>(null);

export const useViewer = () => {
  const ctx = useContext(ViewerContext);
  if (!ctx) throw new Error('useViewer outside ViewerProvider');
  return ctx;
};

const PREFIX = '#view=';

/** Full-screen image viewer. The open image lives in the URL hash, so browser
 *  Back closes it, refresh keeps it open and the link can be shared. */
export function ViewerProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const registry = useRef(new Map<string, Shot>());
  const trigger = useRef<HTMLElement | null>(null);
  const pushedByUs = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [actual, setActual] = useState(false);

  const key = location.hash.startsWith(PREFIX) ? decodeURIComponent(location.hash.slice(PREFIX.length)) : null;
  const [shot, setShot] = useState<Shot | null>(null);

  const register = useCallback((s: Shot) => {
    if (!registry.current.has(s.key)) registry.current.set(s.key, s);
  }, []);

  const open = useCallback(
    (s: Shot, el: HTMLElement) => {
      registry.current.set(s.key, s);
      trigger.current = el;
      pushedByUs.current = true;
      navigate({ pathname: location.pathname, search: location.search, hash: `view=${encodeURIComponent(s.key)}` }, { preventScrollReset: true });
    },
    [navigate, location.pathname, location.search],
  );

  const close = useCallback(() => {
    if (pushedByUs.current) {
      pushedByUs.current = false;
      navigate(-1);
    } else {
      navigate({ pathname: location.pathname, search: location.search, hash: '' }, { replace: true, preventScrollReset: true });
    }
  }, [navigate, location.pathname, location.search]);

  // Sync the dialog with the URL.
  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const s = key ? registry.current.get(key) ?? null : null;
    if (s) {
      setShot(s);
      setActual(false);
      if (!d.open) {
        d.showModal();
        setTimeout(() => d.querySelector<HTMLButtonElement>('[data-close]')?.focus(), 30);
      }
    } else {
      if (d.open) d.close();
      setShot(null);
      if (lastKey.current) {
        const el =
          trigger.current ?? document.querySelector<HTMLElement>(`[data-view="${CSS.escape(lastKey.current)}"]`);
        el?.focus();
      }
      trigger.current = null;
      pushedByUs.current = false;
    }
    lastKey.current = s ? key : null;
  }, [key]);

  const value = useMemo(() => ({ register, open }), [register, open]);
  const img = shot ? getImage(shot.key) : null;

  return (
    <ViewerContext.Provider value={value}>
      {children}
      <dialog
        ref={dialog}
        className="viewer"
        aria-label={shot ? `Full-screen image: ${shot.caption ?? shot.alt}` : 'Full-screen image'}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {shot && img && (
          <>
            <div className="viewer-bar">
              <p className="viewer-caption">{shot.caption ?? shot.alt}</p>
              <div className="viewer-actions">
                <button type="button" className="btn btn-ghost-dark" onClick={() => setActual((a) => !a)} aria-pressed={actual}>
                  {actual ? 'Fit to screen' : 'Actual size'}
                </button>
                <button type="button" className="btn btn-ghost-dark" onClick={close} data-close>
                  Close <span className="kbd" aria-hidden="true">Esc</span>
                </button>
              </div>
            </div>
            <div className={`viewer-stage${actual ? ' is-actual' : ''}`}>
              <img src={largest(img)} width={img.width} height={img.height} alt={shot.alt} />
            </div>
          </>
        )}
      </dialog>
    </ViewerContext.Provider>
  );
}
