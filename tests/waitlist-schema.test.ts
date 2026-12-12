import { describe, expect, it } from 'vitest';
import { MIN_FILL_MS, screenSubmission } from '@/lib/waitlist/schema';

const t0 = 1_760_000_000_000;
const timing = { form_started_at: t0, form_submitted_at: t0 + MIN_FILL_MS + 500 };
const screen = (body: Record<string, unknown>, requireTiming = true) => screenSubmission({ ...timing, ...body }, { requireTiming });

describe('waitlist schema', () => {
  it('accepts a valid submission and keeps only the known fields', () => {
    expect(screen({ email: 'ada@company.com', team_size: '2-5', build_first: 'Our internal tools', website: '' })).toEqual({
      kind: 'ok',
      data: { email: 'ada@company.com', team_size: '2-5', build_first: 'Our internal tools' },
    });
  });

  it('allows free-mail addresses', () => {
    expect(screen({ email: 'someone@gmail.com' }).kind).toBe('ok');
  });

  it('trims and lowercases the email', () => {
    const r = screen({ email: '   Ada.Lovelace@Example.COM  ' });
    expect(r).toEqual({ kind: 'ok', data: { email: 'ada.lovelace@example.com' } });
  });

  it('turns empty optional fields into nothing', () => {
    expect(screen({ email: 'a@b.co', team_size: '', build_first: '   ' })).toEqual({ kind: 'ok', data: { email: 'a@b.co' } });
  });

  it('rejects malformed emails', () => {
    for (const email of ['', 'not-an-email', 'a@b', 'a b@c.io', '@c.io', 'a@.c']) {
      expect(screen({ email })).toEqual({ kind: 'invalid', field: 'email' });
    }
  });

  it('rejects an email over 254 characters', () => {
    const email = `${'a'.repeat(64)}@${'b'.repeat(186)}.com`; // 255
    expect(email.length).toBe(255);
    expect(screen({ email })).toEqual({ kind: 'invalid', field: 'email' });
    expect(screen({ email: email.slice(1) }).kind).toBe('ok'); // 254 is fine
  });

  it('rejects a team size that is not one of the four', () => {
    for (const team_size of ['huge', 'Just me', '2–5', 5]) {
      expect(screen({ email: 'a@b.co', team_size })).toEqual({ kind: 'invalid', field: 'team_size' });
    }
  });

  it('caps build_first at 500 characters and strips control characters', () => {
    expect(screen({ email: 'a@b.co', build_first: 'x'.repeat(500) }).kind).toBe('ok');
    expect(screen({ email: 'a@b.co', build_first: 'x'.repeat(501) })).toEqual({ kind: 'invalid', field: 'build_first' });
    expect(screen({ email: 'a@b.co', build_first: 'line one\nline two\u0007\u0000 end\t' })).toEqual({
      kind: 'ok',
      data: { email: 'a@b.co', build_first: 'line one line two end' },
    });
  });

  it('treats a filled honeypot as a bot, before any other check', () => {
    expect(screen({ email: 'a@b.co', website: 'https://spam.example' })).toEqual({ kind: 'bot', reason: 'honeypot' });
    expect(screen({ email: 'not an email', website: 'x' })).toEqual({ kind: 'bot', reason: 'honeypot' });
    expect(screen({ email: 'a@b.co', website: '   ' }).kind).toBe('ok'); // whitespace only is empty
  });

  it('treats a submit under 2 s after the form appeared as a bot', () => {
    expect(screen({ email: 'a@b.co', form_submitted_at: t0 + MIN_FILL_MS - 1 })).toEqual({ kind: 'bot', reason: 'too_fast' });
    expect(screen({ email: 'a@b.co', form_submitted_at: t0 + MIN_FILL_MS }).kind).toBe('ok');
  });

  it('treats missing timing as a bot when timing is required, and ignores it when not', () => {
    const body = { email: 'a@b.co' };
    expect(screenSubmission(body, { requireTiming: true })).toEqual({ kind: 'bot', reason: 'too_fast' });
    expect(screenSubmission(body, { requireTiming: false }).kind).toBe('ok');
  });

  it('accepts timing sent as strings (a native form post)', () => {
    expect(screenSubmission({ email: 'a@b.co', form_started_at: String(t0), form_submitted_at: String(t0 + 3000) }, { requireTiming: true }).kind).toBe('ok');
  });
});
