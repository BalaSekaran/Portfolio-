import { useEffect, useRef } from 'react';
import { ROLES } from '../data/career';
import { ALL_SKILLS } from '../data/expertise';
import { CAM } from '../stage/plan';
import { setStage } from '../stage/bridge';
import { reducedMotion } from '../motion/engine';

const webgl = () => {
  try {
    const c = document.createElement('canvas');
    // three's renderer needs WebGL2; with only WebGL1 the site shows its no-3D look.
    const gl = c.getContext('webgl2');
    // Let the probe's context go at once: it would sit beside the real one.
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
};

const PANELS = [
  {
    side: 1 as const,
    z: CAM.now - 16,
    kicker: 'Now — Since 2025',
    title: 'Error Makes Clever',
    sub: `${ROLES[0].title} · LMS, CRM and web apps`,
    word: 'Now',
  },
  {
    side: -1 as const,
    z: CAM.before - 15,
    kicker: 'Before — 2022–2025',
    title: 'Changepond',
    sub: 'UI/UX Designer · healthcare, e-commerce, enterprise',
    word: 'Before',
  },
  {
    side: -1 as const,
    z: CAM.before - 27,
    kicker: 'Before — 2021',
    title: 'Richken & Five Two',
    sub: 'Responsive sites, apps and marketing',
    word: '2021',
  },
];

/** The fixed 3D pavilion behind the home page. */
export function StageCanvas({ active, onProgress }: { active: boolean; onProgress: (p: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stage = useRef<import('../stage/Stage').Stage | null>(null);
  const progress = useRef(onProgress);
  const isActive = useRef(active);
  useEffect(() => {
    progress.current = onProgress;
    isActive.current = active;
  });

  useEffect(() => {
    if (!webgl()) {
      document.documentElement.classList.add('no-webgl');
      progress.current(1);
      return;
    }
    let cancelled = false;
    // Three.js loads as its own chunk, so the page text is never waiting on it.
    import('../stage/Stage').then(({ Stage }) => {
      if (cancelled || !ref.current) return;
      let s: InstanceType<typeof Stage>;
      try {
        s = new Stage(ref.current, {
          reduced: reducedMotion(),
          onProgress: (p) => progress.current(p),
          tags: ALL_SKILLS,
          panels: PANELS,
        });
      } catch {
        // No usable GPU after all: the plain page, at once, not a stuck loader.
        document.documentElement.classList.add('no-webgl');
        progress.current(1);
        return;
      }
      s.setActive(isActive.current);
      stage.current = s;
      setStage(s);
    }).catch(() => {
      // The 3D code could not load (offline, a bad deploy): the plain page.
      if (cancelled) return;
      document.documentElement.classList.add('no-webgl');
      progress.current(1);
    });
    return () => {
      cancelled = true;
      stage.current?.dispose();
      stage.current = null;
      setStage(null);
    };
  }, []);

  useEffect(() => {
    stage.current?.setActive(active);
  }, [active]);

  return (
    <>
      <div className="sky" aria-hidden="true" />
      <div className="stage" aria-hidden="true">
        <canvas ref={ref} className="stage__canvas" />
      </div>
      <p className="nib-say" data-nib-say aria-live="polite" />
    </>
  );
}
