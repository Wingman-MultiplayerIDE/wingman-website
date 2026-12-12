import type { Metadata } from 'next';
import Link from 'next/link';
import { PageTransition } from '@/components/PageTransition';
import { notFound as c } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'This page didn’t print. Head back to the Wingman front page.',
};

// Designed 404: the LRO Moon as a pre-rendered dither (a static image, no WebGL), cropped to cover
// the whole frame, Bone dots on Graphite.
export default function NotFound() {
  return (
    <PageTransition>
      <section className="nf" data-sec data-palette="lost" aria-labelledby="nf-title">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="nf__moon" data-depth="media" src="/stills/moon-atkinson.webp" loading="lazy" alt="The near side of the Moon." width={600} height={600} />
        <span className="nf__star" data-star aria-hidden="true" />
        <div className="nf__copy">
          <p className="nf__code" data-depth="type" aria-hidden="true">
            404
          </p>
          <div data-depth="sub">
            <h1 id="nf-title" className="nf__title">
              {c.title}
            </h1>
            <p className="nf__body">{c.body}</p>
            <Link className="nf__link btn" href="/">
              <span className="btn__plate" aria-hidden="true" />
              <span className="btn__label">{c.cta}</span>
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
