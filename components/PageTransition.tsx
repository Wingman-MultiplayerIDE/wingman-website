'use client';
// Route change = re-registration. Each page wraps itself in this, so React animates only when a
// page enters or exits during a navigation: the outgoing page splits into C/M/Y plates and the
// incoming one wipes in and snaps into register (app/sections.css, ::view-transition-*(.register)).
// default="none" matters: lazy components revealing inside the page
// must NOT start a view transition, or the page is lifted above the fixed press mid-load.
// It also marks the page as hydrated, so StringTune never touches DOM React hasn't claimed.
import { ViewTransition, useEffect } from 'react';

export function PageTransition({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.hydrated = '1';
    window.dispatchEvent(new Event('wm:hydrated'));
  }, []);
  return (
    <ViewTransition enter="register" exit="register" default="none">
      {children}
    </ViewTransition>
  );
}
