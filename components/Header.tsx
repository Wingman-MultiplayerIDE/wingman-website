'use client';
// Fixed corner frame: the logo top-left as a clean inline vector (no plate; its colour follows the
// ground through --ink: Ink on light, Bone on dark), and the site's one call to action top-right.
// On /soon, where that action lives, the button steps aside.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/Logo';
import { footer } from '@/lib/content';

export function Header() {
  const onSoon = usePathname() === '/soon';
  return (
    <header className="masthead">
      <Link className="masthead__home" href="/" aria-label="Wingman, home">
        <Logo />
      </Link>
      {!onSoon && (
        <Link className="masthead__cta btn" href="/soon">
          <span className="btn__plate" aria-hidden="true" />
          <span className="btn__label">{footer.cta}</span>
        </Link>
      )}
    </header>
  );
}
