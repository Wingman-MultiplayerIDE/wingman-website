// The waitlist form's one schema. Both sides use it: the /soon form (before it sends anything)
// and POST /api/waitlist (which never trusts the form). Plain TypeScript + zod: no Node-only
// modules, so it runs in the browser, on Node and on Workers alike.
import { z } from 'zod';

/** The team sizes the form offers: `value` is stored, `label` is shown. */
export const TEAM_SIZES = [
  { value: 'solo', label: 'Just me' },
  { value: '2-5', label: '2–5' },
  { value: '6-20', label: '6–20' },
  { value: '21+', label: '21+' },
] as const;
export type TeamSize = (typeof TEAM_SIZES)[number]['value'];

export const EMAIL_MAX = 254;
export const BUILD_FIRST_MAX = 500;
/** A submission sooner than this after the form appeared is a bot (people can't type that fast). */
export const MIN_FILL_MS = 2000;

// something@something.tld: one simple check. Free-mail addresses are welcome.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const blankToUndefined = (v: unknown) => (v === null || v === undefined || (typeof v === 'string' && v.trim() === '') ? undefined : v);
/** Control characters (line breaks included) become spaces; runs of space collapse. */
const cleanText = (v: unknown) =>
  typeof v === 'string'
    ? v
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    : v;

export const waitlistFields = z.object({
  email: z.string().trim().toLowerCase().max(EMAIL_MAX).regex(EMAIL),
  team_size: z.preprocess(blankToUndefined, z.enum(['solo', '2-5', '6-20', '21+']).optional()),
  build_first: z.preprocess((v) => blankToUndefined(cleanText(v)), z.string().max(BUILD_FIRST_MAX).optional()),
});
export type WaitlistInput = z.infer<typeof waitlistFields>;
export type WaitlistField = keyof WaitlistInput;

export type Screened =
  | { kind: 'ok'; data: WaitlistInput }
  | { kind: 'invalid'; field: WaitlistField }
  /** Looks like a bot: answer as if it worked, store nothing. */
  | { kind: 'bot'; reason: 'honeypot' | 'too_fast' };

const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);

/**
 * Screens one raw submission.
 * - `website` is the honeypot: any value means a bot.
 * - `form_started_at` / `form_submitted_at` are both read from the visitor's own clock, so a
 *   device whose clock is off never makes a person look like a bot. `requireTiming` is false only
 *   for posts that cannot carry them (the form posted with JavaScript off).
 */
export function screenSubmission(raw: unknown, opts: { requireTiming: boolean }): Screened {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (typeof body.website === 'string' ? body.website.trim() !== '' : body.website != null) return { kind: 'bot', reason: 'honeypot' };
  if (opts.requireTiming) {
    const started = num(body.form_started_at);
    const submitted = num(body.form_submitted_at);
    if (!Number.isFinite(started) || !Number.isFinite(submitted) || submitted - started < MIN_FILL_MS) return { kind: 'bot', reason: 'too_fast' };
  }
  const parsed = waitlistFields.safeParse(body);
  if (!parsed.success) return { kind: 'invalid', field: (parsed.error.issues[0]?.path[0] as WaitlistField) ?? 'email' };
  return { kind: 'ok', data: parsed.data };
}

/** What POST /api/waitlist answers (JSON), and what the form turns into a state. */
export type WaitlistStatus = 'joined' | 'already' | 'invalid' | 'slow_down' | 'error';
export type WaitlistResponse = { status: WaitlistStatus; field?: string };
