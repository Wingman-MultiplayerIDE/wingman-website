import type { Metadata } from 'next';
import { PageTransition } from '@/components/PageTransition';
import { plans as c } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Pick your seat',
  description: 'Wingman plans: Free, Pro and Enterprise. Prices are announced at launch.',
};

// /plans · "Pick your seat." Three plans as three printed plates with an overprint hover. Prices are
// not decided, so none is shown; only the differences on record are listed. The page's one call
// to action is the header's "Save a seat".
export default function Plans() {
  return (
    <PageTransition>
      <section className="plans" data-sec data-palette="plans" aria-labelledby="plans-title">
        <header className="plans__head">
          <h1 id="plans-title" className="plans__title" data-depth="type">
            Pick your seat.
          </h1>
          <span className="plans__star" data-star aria-hidden="true" />
        </header>
        <ul className="plans__grid">
          {c.tiers.map((t, i) => (
            <li key={t.name} className={`seat seat--${i}`} data-depth="sub" data-rate={(0.04 + i * 0.03).toFixed(3)} data-amp={(6 + i * 3).toFixed(0)}>
              <article className="seat__plate" aria-labelledby={`seat-${i}`}>
                <i className="seat__ink seat__ink--a" aria-hidden="true" />
                <i className="seat__ink seat__ink--b" aria-hidden="true" />
                <div className="seat__body">
                  <p className="seat__no" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </p>
                  <h2 className="seat__name" id={`seat-${i}`}>
                    {t.name}
                  </h2>
                  <p className="seat__price">{t.price}</p>
                  <p className="seat__lead">{t.lead}</p>
                  <ul className="seat__points">
                    {t.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              </article>
            </li>
          ))}
        </ul>
        <p className="plans__note" data-depth="marks">
          {c.note}
        </p>
      </section>
    </PageTransition>
  );
}
