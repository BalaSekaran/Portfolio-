import { useEffect } from 'react';
import type { Shot as ShotT } from '../data/projects';
import { Img } from './Img';
import { useViewer } from './Viewer';

type Props = {
  shot: ShotT;
  sizes?: string;
  eager?: boolean;
  className?: string;
};

/** A captioned screen with a keyboard-accessible "View full screen" control. */
export function ShotFigure({ shot, sizes, eager, className = '' }: Props) {
  const { register, open } = useViewer();
  useEffect(() => register(shot), [register, shot]);
  return (
    <figure className={`shot ${className}`}>
      <div className="shot-frame">
        <Img k={shot.key} alt={shot.alt} sizes={sizes} eager={eager} />
      </div>
      <figcaption>
        {shot.caption && <span className="shot-caption">{shot.caption}</span>}
        <button type="button" className="view-btn" data-view={shot.key} onClick={(e) => open(shot, e.currentTarget)}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M6 2H2v4M10 2h4v4M6 14H2v-4M10 14h4v-4" />
          </svg>
          View full screen<span className="sr-only">: {shot.caption ?? shot.alt}</span>
        </button>
      </figcaption>
    </figure>
  );
}
