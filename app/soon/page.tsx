import type { Metadata } from 'next';
import { PageTransition } from '@/components/PageTransition';
import { Soon } from '@/components/Soon';
import { soon } from '@/lib/content';

export const metadata: Metadata = {
  title: 'The room opens soon',
  description: soon.body,
};

export default function SoonPage() {
  return (
    <PageTransition>
      <Soon launchDate={process.env.NEXT_PUBLIC_LAUNCH_DATE ?? null} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null} />
    </PageTransition>
  );
}
