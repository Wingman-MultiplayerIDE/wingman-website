'use client';
// The fixed corner frame never sits on content for long: it steps aside while scrolling down and
// returns on scroll up (and always at the top). Driven by ScrollTrigger on the one clock.
import { useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { bootEngine } from '@/lib/engine/boot';

export function HeaderBehaviour() {
  useEffect(() => {
    bootEngine();
    const head = document.querySelector<HTMLElement>('.masthead');
    if (!head) return;
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const away = self.direction === 1 && self.scroll() > 120;
        head.classList.toggle('is-away', away);
      },
    });
    const onFocus = () => head.classList.remove('is-away');
    head.addEventListener('focusin', onFocus);
    return () => {
      st.kill();
      head.removeEventListener('focusin', onFocus);
    };
  }, []);
  return null;
}
