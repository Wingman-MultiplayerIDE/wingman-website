import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BODY_LIMIT, handleLegacyEarlyAccess, handleWaitlist, type Deps } from '@/lib/waitlist/server';

const HOOK = 'https://script.google.com/macros/s/test-deployment/exec';
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const ENV = { WAITLIST_WEBHOOK_URL: HOOK, WAITLIST_WEBHOOK_SECRET: 'test-hook-secret' };
const t0 = 1_760_000_000_000;
const valid = { email: 'Ada@Company.com ', team_size: '6-20', build_first: 'Our internal tools', website: '', form_started_at: t0, form_submitted_at: t0 + 4000 };

type Call = { url: string; init: RequestInit; body: Record<string, unknown> };
function fakeFetch(...answers: (Response | 'hang' | Error)[]) {
  const calls: Call[] = [];
  const fn = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ url: String(input), init, body: JSON.parse(String(init.body ?? '{}')) });
    const a = answers.shift() ?? new Error('unexpected extra fetch');
    if (a === 'hang')
      return new Promise<Response>((_, reject) => {
        init.signal?.addEventListener('abort', () => reject(init.signal!.reason));
      });
    if (a instanceof Error) throw a;
    return a;
  });
  return { fn: fn as unknown as typeof fetch, calls };
}
const deps = (f: typeof fetch, env: Record<string, string | undefined> = ENV): Deps => ({ env, fetch: f, timeoutMs: 50, retryDelayMs: 1 });
const post = (body: unknown, headers: Record<string, string> = { 'content-type': 'application/json' }, path = '/api/waitlist') =>
  new Request(`http://localhost${path}`, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
const hook = (status: number, body: unknown = status === 200 ? { ok: true, already: false } : { ok: false, error: 'x' }) =>
  Response.json(body, { status });

let errors: ReturnType<typeof vi.spyOn>;
let warns: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  warns = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());
const logged = () => errors.mock.calls.map((c: unknown[]) => c.join(' ')).join('\n');

describe('POST /api/waitlist', () => {
  it('joined: posts the sign-up and the secret to the webhook', async () => {
    const f = fakeFetch(hook(200));
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'joined' });
    expect(f.calls).toHaveLength(1);
    expect(f.calls[0].url).toBe(HOOK);
    expect((f.calls[0].init.headers as Record<string, string>)['X-Waitlist-Secret']).toBe('test-hook-secret');
    expect(f.calls[0].init.redirect).toBe('follow');
    const { submitted_at, ...rest } = f.calls[0].body;
    expect(rest).toEqual({
      secret: 'test-hook-secret',
      email: 'ada@company.com',
      team_size: '6-20',
      team: '6–20',
      build_first: 'Our internal tools',
      source: 'soon',
    });
    expect(Number.isNaN(Date.parse(String(submitted_at)))).toBe(false);
    expect(f.calls[0].init.signal).toBeInstanceOf(AbortSignal);
  });

  it('already: the receiver saying already:true is a calm "already", not an error', async () => {
    const f = fakeFetch(hook(200, { ok: true, already: true }));
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'already' });
  });

  it('invalid: answers 400 with the field and never calls the webhook', async () => {
    const f = fakeFetch();
    for (const [body, field] of [
      [{ ...valid, email: 'nope' }, 'email'],
      [{ ...valid, team_size: 'huge' }, 'team_size'],
      [{ ...valid, build_first: 'x'.repeat(501) }, 'build_first'],
    ] as const) {
      const res = await handleWaitlist(post(body), deps(f.fn));
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ status: 'invalid', field });
    }
    expect(f.calls).toHaveLength(0);
  });

  it('invalid: an address the receiver refuses comes back as an email problem', async () => {
    const f = fakeFetch(hook(200, { ok: false, error: 'bad_email' }));
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ status: 'invalid', field: 'email' });
  });

  it('429: the webhook rate-limits twice → slow_down (one retry first)', async () => {
    const f = fakeFetch(hook(429), hook(429));
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ status: 'slow_down' });
    expect(f.calls).toHaveLength(2);
    expect(logged()).toContain('[waitlist] the webhook is rate-limiting us');
  });

  it('429 once, then fine → joined', async () => {
    const f = fakeFetch(hook(429), hook(200));
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(await res.json()).toEqual({ status: 'joined' });
  });

  it('storage 500: answers {status:"error"} only, and logs the real cause', async () => {
    const f = fakeFetch(hook(500, { ok: false, error: 'Internal error' }));
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(res.status).toBe(500);
    expect(await res.text()).toBe('{"status":"error"}');
    expect(logged()).toContain('[waitlist] the webhook answered 500: Internal error; this sign-up was NOT saved');
  });

  it('a wrong secret is logged plainly', async () => {
    const f = fakeFetch(hook(200, { ok: false, error: 'bad_secret' }));
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(res.status).toBe(500);
    expect(logged()).toContain('[waitlist] the webhook rejected WAITLIST_WEBHOOK_SECRET');
  });

  it('a 200 HTML page (Google sign-in: the web app is not open to Anyone) is a failure, not a save', async () => {
    const f = fakeFetch(new Response('<!doctype html><title>Sign in</title>', { status: 200, headers: { 'content-type': 'text/html' } }));
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ status: 'error' });
    expect(logged()).toContain('[waitlist] the webhook answered 200 without JSON');
    expect(logged()).toContain('Who has access: Anyone');
  });

  it('a 200 JSON without ok:true is a failure, not a save', async () => {
    const f = fakeFetch(Response.json({ received: true }));
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(res.status).toBe(500);
  });

  it('storage timeout: no answer within the limit → 500 and a clear log', async () => {
    const f = fakeFetch('hang');
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ status: 'error' });
    expect(logged()).toContain('[waitlist] the webhook did not answer within 0.05 s');
  });

  it('network failure → 500 and a clear log', async () => {
    const f = fakeFetch(new TypeError('fetch failed'));
    const res = await handleWaitlist(post(valid), deps(f.fn));
    expect(res.status).toBe(500);
    expect(logged()).toContain('[waitlist] the webhook request failed: TypeError: fetch failed');
  });

  it('missing env var → 500 with a clear log, and nothing sent anywhere', async () => {
    for (const [env, name] of [
      [{ WAITLIST_WEBHOOK_SECRET: 's' }, 'WAITLIST_WEBHOOK_URL is not set'],
      [{ WAITLIST_WEBHOOK_URL: HOOK }, 'WAITLIST_WEBHOOK_SECRET is not set'],
      [{ WAITLIST_WEBHOOK_URL: 'http://example.com/hook', WAITLIST_WEBHOOK_SECRET: 's' }, 'WAITLIST_WEBHOOK_URL must start with https://'],
    ] as const) {
      errors.mockClear();
      const f = fakeFetch();
      const res = await handleWaitlist(post(valid), deps(f.fn, env));
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ status: 'error' });
      expect(logged()).toContain(`[waitlist] ${name}; this sign-up was NOT saved`);
      expect(f.calls).toHaveLength(0);
    }
  });

  it('honeypot or a too-fast submit: answers joined, stores nothing', async () => {
    const f = fakeFetch();
    for (const body of [
      { ...valid, website: 'https://spam.example' },
      { ...valid, form_submitted_at: t0 + 500 },
      { email: 'a@b.co' }, // no timing at all
    ]) {
      const res = await handleWaitlist(post(body), deps(f.fn));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ status: 'joined' });
    }
    expect(f.calls).toHaveLength(0);
    const dropped = warns.mock.calls.map((c: unknown[]) => c.join(' ')).join('\n');
    expect(dropped).toContain('[waitlist] dropped a submission that looked automated (honeypot)');
    expect(dropped).toContain('[waitlist] dropped a submission that looked automated (too_fast)');
  });

  it('refuses other methods, content types, oversized and malformed bodies', async () => {
    const f = fakeFetch();
    const get = await handleWaitlist(new Request('http://localhost/api/waitlist'), deps(f.fn));
    expect(get.status).toBe(405);
    expect(get.headers.get('allow')).toBe('POST');
    expect((await handleWaitlist(post(JSON.stringify(valid), { 'content-type': 'text/plain' }), deps(f.fn))).status).toBe(415);
    expect((await handleWaitlist(post({ ...valid, build_first: 'x'.repeat(BODY_LIMIT) }), deps(f.fn))).status).toBe(413);
    const bad = await handleWaitlist(post('{"email":'), deps(f.fn));
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({ status: 'invalid', field: 'body' });
    expect((await handleWaitlist(post('[1,2]'), deps(f.fn))).status).toBe(400);
    expect(f.calls).toHaveLength(0);
  });

  it('a form posted with JavaScript off is stored and redirected to /soon/joined (no timing needed)', async () => {
    const f = fakeFetch(hook(200));
    const form = new URLSearchParams({ email: 'ada@company.com', team_size: '', build_first: '', website: '', form_started_at: '' });
    const res = await handleWaitlist(post(form.toString(), { 'content-type': 'application/x-www-form-urlencoded' }), deps(f.fn));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/soon/joined');
    expect(f.calls[0].body.email).toBe('ada@company.com');
  });

  it('a no-JS post with a bad email is redirected to /soon/invalid', async () => {
    const form = new URLSearchParams({ email: 'nope' });
    const res = await handleWaitlist(post(form.toString(), { 'content-type': 'application/x-www-form-urlencoded' }), deps(fakeFetch().fn));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/soon/invalid');
  });

  describe('with Turnstile configured', () => {
    const env = { ...ENV, NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'site', TURNSTILE_SECRET_KEY: 'secret' };

    it('no token → invalid turnstile, nothing stored', async () => {
      const f = fakeFetch();
      const res = await handleWaitlist(post(valid), deps(f.fn, env));
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ status: 'invalid', field: 'turnstile' });
      expect(f.calls).toHaveLength(0);
    });

    it('a passing token → verified with the secret, then stored', async () => {
      const f = fakeFetch(Response.json({ success: true }), hook(200));
      const res = await handleWaitlist(post({ ...valid, turnstile_token: 'tok' }, { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9' }), deps(f.fn, env));
      expect(await res.json()).toEqual({ status: 'joined' });
      expect(f.calls[0].url).toBe(SITEVERIFY);
      expect(f.calls[0].body).toEqual({ secret: 'secret', response: 'tok', remoteip: '203.0.113.9' });
      expect(f.calls[1].url).toBe(HOOK);
    });

    it('a refused token → invalid turnstile, nothing stored', async () => {
      const f = fakeFetch(Response.json({ success: false, 'error-codes': ['invalid-input-response'] }));
      const res = await handleWaitlist(post({ ...valid, turnstile_token: 'bad' }), deps(f.fn, env));
      expect(await res.json()).toEqual({ status: 'invalid', field: 'turnstile' });
      expect(f.calls).toHaveLength(1);
    });

    it('siteverify down → 500 and a clear log', async () => {
      const f = fakeFetch(new TypeError('fetch failed'));
      const res = await handleWaitlist(post({ ...valid, turnstile_token: 'tok' }), deps(f.fn, env));
      expect(res.status).toBe(500);
      expect(logged()).toContain('[waitlist] Turnstile siteverify did not answer');
    });

    it('half-configured → skips the check but says so in the log', async () => {
      const f = fakeFetch(hook(200));
      const res = await handleWaitlist(post(valid), deps(f.fn, { ...ENV, TURNSTILE_SECRET_KEY: 'secret' }));
      expect(await res.json()).toEqual({ status: 'joined' });
      expect(logged()).toContain('[waitlist] Turnstile is half-configured');
    });
  });
});

describe('POST /api/early-access (tabs opened before this release)', () => {
  const old = (body: unknown) => post(body, { 'content-type': 'application/json' }, '/api/early-access');

  it('stores through the same path and answers in the old shape', async () => {
    const f = fakeFetch(hook(200));
    const res = await handleLegacyEarlyAccess(old({ email: 'ada@company.com', team: '2–5', first: 'A CRM', website: '', source: 'soon' }), deps(f.fn));
    expect(await res.json()).toEqual({ ok: true, already: false });
    expect(f.calls[0].body).toMatchObject({ email: 'ada@company.com', team_size: '2-5', team: '2–5', build_first: 'A CRM' });
  });

  it('maps already / invalid / failure to the codes the old form understands', async () => {
    expect(await (await handleLegacyEarlyAccess(old({ email: 'a@b.co' }), deps(fakeFetch(hook(200, { ok: true, already: true })).fn))).json()).toEqual({ ok: true, already: true });
    const bad = await handleLegacyEarlyAccess(old({ email: 'nope' }), deps(fakeFetch().fn));
    expect([bad.status, await bad.json()]).toEqual([400, { ok: false, code: 'invalid_email' }]);
    const down = await handleLegacyEarlyAccess(old({ email: 'a@b.co' }), deps(fakeFetch(hook(500)).fn));
    expect([down.status, await down.json()]).toEqual([502, { ok: false, code: 'store_failed' }]);
  });

  it('still drops a filled honeypot', async () => {
    const f = fakeFetch();
    const res = await handleLegacyEarlyAccess(old({ email: 'a@b.co', website: 'x' }), deps(f.fn));
    expect(await res.json()).toEqual({ ok: true, already: false });
    expect(f.calls).toHaveLength(0);
  });
});
