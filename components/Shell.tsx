'use client';
// The page shell's fixed layers: the HeroStage canvas (on the ground, under the page) and the
// travelling star (over it). Mounted once in the layout, before everything else, so the stage's
// context exists before any section asks for it.
import { useLayoutEffect, useRef } from 'react';
import { bootEngine } from '@/lib/engine/boot';
import { stage } from '@/lib/engine/stage';
import { initStar } from '@/lib/engine/star';
import { LOGO_STAR, STAR_BOX } from '@/lib/logo';

export function Shell() {
  const host = useRef<HTMLDivElement>(null);
  const starEl = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    bootEngine();
    stage.init(host.current!);
    initStar(starEl.current!);
  }, []);
  return (
    <>
      <div ref={host} id="stage" className="stage" aria-hidden="true" />
      <div ref={starEl} className="star" aria-hidden="true">
        <i className="star__ring" />
        <svg viewBox={`${STAR_BOX.x} ${STAR_BOX.y} ${STAR_BOX.w} ${STAR_BOX.h}`} focusable="false">
          <path fill="currentColor" d={LOGO_STAR} />
        </svg>
      </div>
    </>
  );
}
