// The Wingman logo as a clean inline vector (single trace, no halo, no plate). It is drawn in
// currentColor, so it follows the ground: Ink on light, Bone on dark, changing as the ground
// variables change. `star={false}` leaves the four-point star out: the travelling star sits there.
import { LOGO_BODY, LOGO_STAR, LOGO_VIEWBOX } from '@/lib/logo';

export function Logo({ className, star = true, title }: { className?: string; star?: boolean; title?: string }) {
  return (
    <svg className={className} viewBox={LOGO_VIEWBOX} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
      <path fill="currentColor" fillRule="evenodd" d={LOGO_BODY} />
      <path className={star ? undefined : 'logo__star'} fill="currentColor" d={LOGO_STAR} />
    </svg>
  );
}
