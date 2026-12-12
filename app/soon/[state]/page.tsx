// /soon/<state>: where the server sends a waitlist form posted with JavaScript off (a 303 from
// POST /api/waitlist). Each draws /soon in that state, prerendered. Not indexed, not in the sitemap.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageTransition } from '@/components/PageTransition';
import { Soon, type SoonPhase } from '@/components/Soon';
import { soon } from '@/lib/content';

const STATES: Record<string, SoonPhase> = {
  joined: 'joined',
  already: 'already',
  invalid: 'invalid',
  'slow-down': 'slow_down',
  error: 'error',
};

export function generateStaticParams() {
  return Object.keys(STATES).map((state) => ({ state }));
}

export const metadata: Metadata = {
  title: 'The room opens soon',
  description: soon.body,
  robots: { index: false, follow: false },
};

export default async function SoonState({ params }: PageProps<'/soon/[state]'>) {
  const { state } = await params;
  const phase = STATES[state];
  if (!phase) notFound();
  return (
    <PageTransition>
      <Soon
        launchDate={process.env.NEXT_PUBLIC_LAUNCH_DATE ?? null}
        turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null}
        initial={phase}
      />
    </PageTransition>
  );
}
