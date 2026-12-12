// Server side of the waitlist: POST /api/waitlist (and, for one release, the old
// /api/early-access path that already-open tabs still post to). Sign-ups are sent to a webhook
// (WAITLIST_WEBHOOK_URL) that stores them, by default a Google Sheet. Runtime-neutral on purpose: only fetch, Request,
// Response, URLSearchParams, TextDecoder and AbortSignal, no Node-only modules and no state kept
// between requests, so it runs the same on Vercel and on Cloudflare Workers.
// Never imported by a client component: the secrets below must stay on the server.
import { screenSubmission, TEAM_SIZES, type WaitlistInput, type WaitlistResponse } from './schema';

export const BODY_LIMIT = 4 * 1024;
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export type Env = Record<string, string | undefined>;
export type Deps = {
  env: Env;
  fetch: typeof fetch;
  /** limit for each outside call (the webhook, Turnstile); Apps Script can take a few seconds cold */
  timeoutMs: number;
  /** wait before the one retry when the webhook answers 429 */
  retryDelayMs: number;
};
export const defaultDeps = (): Deps => ({ env: process.env, fetch: globalThis.fetch.bind(globalThis), timeoutMs: 10000, retryDelayMs: 1000 });

const log = (msg: string) => console.error(`[waitlist] ${msg}`);
const errorText = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : String(e));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Thrown when a store or check failed for a reason the visitor can't fix. Logged, never shown. */
class Failure extends Error {}

// ── Turnstile (optional) ────────────────────────────────────────────────────────────────────
type Turnstile = { on: true; secret: string } | { on: false };
function turnstileConfig(env: Env): Turnstile {
  const site = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const secret = env.TURNSTILE_SECRET_KEY;
  if (site && secret) return { on: true, secret };
  if (site || secret) log('Turnstile is half-configured (set both NEXT_PUBLIC_TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY, or neither); the bot check was skipped');
  return { on: false };
}

async function turnstilePassed(token: string, secret: string, ip: string | null, deps: Deps): Promise<boolean> {
  let res: Response;
  try {
    res = await deps.fetch(SITEVERIFY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token, ...(ip ? { remoteip: ip } : {}) }),
      signal: AbortSignal.timeout(deps.timeoutMs),
    });
  } catch (e) {
    throw new Failure(`Turnstile siteverify did not answer: ${errorText(e)}`);
  }
  const data = (await res.json().catch(() => null)) as { success?: boolean; 'error-codes'?: string[] } | null;
  if (!res.ok || !data) throw new Failure(`Turnstile siteverify answered ${res.status} without a usable body`);
  if (!data.success) console.warn(`[waitlist] Turnstile refused a token: ${(data['error-codes'] ?? []).join(', ') || 'no reason given'}`);
  return data.success === true;
}

// ── Store: a webhook ────────────────────────────────────────────────────────────────────────
// Each sign-up is POSTed as JSON to WAITLIST_WEBHOOK_URL: a Google Apps Script web app that appends
// it to a Sheet (DESIGN.md, Waitlist), or an n8n Webhook node, or anything that answers the same
// way. The receiver must answer 2xx with JSON { ok: true } (plus already: true when the email was
// on the list). Anything else, including a 200 HTML page (Google's sign-in or error pages), is a
// failure: a sign-up is only reported as saved when the receiver said it saved it.
type Stored = 'joined' | 'already' | 'invalid_email' | 'slow_down';
type Receipt = { ok?: unknown; already?: unknown; error?: unknown } | null;

const describe = (receipt: Receipt) => (receipt && typeof receipt.error === 'string' ? receipt.error : 'no reason given');

async function sendToWebhook(data: WaitlistInput, url: string, secret: string, deps: Deps): Promise<Stored> {
  const body = JSON.stringify({
    secret,
    email: data.email,
    team_size: data.team_size ?? '',
    team: TEAM_SIZES.find((t) => t.value === data.team_size)?.label ?? '',
    build_first: data.build_first ?? '',
    source: 'soon',
    submitted_at: new Date().toISOString(),
  });
  for (let attempt = 1; ; attempt++) {
    let res: Response;
    try {
      res = await deps.fetch(url, {
        method: 'POST',
        // the secret is in the body too: Apps Script can't read request headers
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Waitlist-Secret': secret },
        body,
        // Apps Script answers a POST with a 302 to the result: follow it
        redirect: 'follow',
        signal: AbortSignal.timeout(deps.timeoutMs),
      });
    } catch (e) {
      const timedOut = e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError');
      throw new Failure(timedOut ? `the webhook did not answer within ${deps.timeoutMs / 1000} s` : `the webhook request failed: ${errorText(e)}`);
    }
    if (res.status === 429) {
      if (attempt === 1) {
        await sleep(deps.retryDelayMs);
        continue;
      }
      log('the webhook is rate-limiting us (429 twice); the visitor was asked to try again in a few minutes');
      return 'slow_down';
    }
    const text = await res.text().catch(() => '');
    let receipt: Receipt = null;
    try {
      receipt = JSON.parse(text) as Receipt;
    } catch {
      // not JSON: usually Google's sign-in page, because the web app isn't open to "Anyone"
    }
    if (res.ok && receipt?.ok === true) return receipt.already === true ? 'already' : 'joined';
    if (receipt?.error === 'bad_email') return 'invalid_email';
    if (receipt?.error === 'bad_secret') throw new Failure('the webhook rejected WAITLIST_WEBHOOK_SECRET (it must match the receiver\'s SECRET)');
    if (!receipt || typeof receipt !== 'object') {
      throw new Failure(
        `the webhook answered ${res.status} without JSON (for Apps Script: deploy as a web app with "Who has access: Anyone" and use the URL ending in /exec)`,
      );
    }
    throw new Failure(`the webhook answered ${res.status}: ${describe(receipt)}`);
  }
}

// ── One submission, whatever path it came in on ─────────────────────────────────────────────
export async function processSubmission(
  raw: unknown,
  ctx: { requireTiming: boolean; checkTurnstile: boolean; token: string | null; ip: string | null },
  deps: Deps,
): Promise<WaitlistResponse> {
  const s = screenSubmission(raw, { requireTiming: ctx.requireTiming });
  if (s.kind === 'bot') {
    console.warn(`[waitlist] dropped a submission that looked automated (${s.reason}); answered as joined`);
    return { status: 'joined' };
  }
  if (s.kind === 'invalid') return { status: 'invalid', field: s.field };

  const url = deps.env.WAITLIST_WEBHOOK_URL;
  const secret = deps.env.WAITLIST_WEBHOOK_SECRET;
  if (!url || !secret) {
    log(`${!url ? 'WAITLIST_WEBHOOK_URL' : 'WAITLIST_WEBHOOK_SECRET'} is not set; this sign-up was NOT saved`);
    return { status: 'error' };
  }
  if (!url.startsWith('https://')) {
    log('WAITLIST_WEBHOOK_URL must start with https://; this sign-up was NOT saved');
    return { status: 'error' };
  }
  try {
    const ts = ctx.checkTurnstile ? turnstileConfig(deps.env) : ({ on: false } as const);
    if (ts.on && !(ctx.token && (await turnstilePassed(ctx.token, ts.secret, ctx.ip, deps)))) {
      return { status: 'invalid', field: 'turnstile' };
    }
    const stored = await sendToWebhook(s.data, url, secret, deps);
    if (stored === 'invalid_email') return { status: 'invalid', field: 'email' };
    return { status: stored };
  } catch (e) {
    // a Failure already says what happened in plain words; anything else is unexpected
    log(`${e instanceof Failure ? e.message : `unexpected ${errorText(e)}`}; this sign-up was NOT saved`);
    return { status: 'error' };
  }
}

// ── HTTP ────────────────────────────────────────────────────────────────────────────────────
const HTTP: Record<WaitlistResponse['status'], number> = { joined: 200, already: 200, invalid: 400, slow_down: 429, error: 500 };
const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

/** Reads at most `limit` bytes; null when the body is bigger. */
async function readLimited(req: Request, limit: number): Promise<string | null> {
  if (Number(req.headers.get('content-length') ?? 0) > limit) return null;
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

const clientIp = (req: Request) =>
  req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || null;

type Body = { kind: 'ok'; raw: Record<string, unknown>; form: boolean } | { kind: 'refused'; response: Response };

async function readBody(req: Request, allowForm: boolean): Promise<Body> {
  if (req.method !== 'POST') return { kind: 'refused', response: json({ status: 'invalid', field: 'method' }, 405, { Allow: 'POST' }) };
  const type = (req.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const form = allowForm && type === 'application/x-www-form-urlencoded';
  if (type !== 'application/json' && !form) return { kind: 'refused', response: json({ status: 'invalid', field: 'body' }, 415) };
  const text = await readLimited(req, BODY_LIMIT);
  if (text === null) return { kind: 'refused', response: json({ status: 'invalid', field: 'body' }, 413) };
  if (form) return { kind: 'ok', raw: Object.fromEntries(new URLSearchParams(text)), form };
  try {
    const raw = JSON.parse(text) as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('not an object');
    return { kind: 'ok', raw: raw as Record<string, unknown>, form };
  } catch {
    return { kind: 'refused', response: json({ status: 'invalid', field: 'body' }, 400) };
  }
}

/** Where a form posted with JavaScript off is sent afterwards: /soon drawn in that state. */
export const NO_JS_PAGE: Record<WaitlistResponse['status'], string> = {
  joined: '/soon/joined',
  already: '/soon/already',
  invalid: '/soon/invalid',
  slow_down: '/soon/slow-down',
  error: '/soon/error',
};

/**
 * POST /api/waitlist. JSON in, JSON out. A form posted with JavaScript off
 * (application/x-www-form-urlencoded) gets a 303 to the matching /soon state page instead.
 */
export async function handleWaitlist(req: Request, deps: Deps = defaultDeps()): Promise<Response> {
  const body = await readBody(req, true);
  if (body.kind === 'refused') return body.response;
  const token = String(body.raw.turnstile_token ?? body.raw['cf-turnstile-response'] ?? '') || null;
  const out = await processSubmission(body.raw, { requireTiming: !body.form, checkTurnstile: true, token, ip: clientIp(req) }, deps);
  if (body.form) return new Response(null, { status: 303, headers: { Location: NO_JS_PAGE[out.status], 'Cache-Control': 'no-store' } });
  return json(out, HTTP[out.status]);
}

/**
 * POST /api/early-access: the path the previous release of the form posted to. Tabs opened before
 * this release still run that code, so this path keeps working for them (same checks, same store)
 * and answers in the old shape. It can't carry timing or a Turnstile token. Remove it a week
 * after this release is live (DESIGN.md, Waitlist).
 */
export async function handleLegacyEarlyAccess(req: Request, deps: Deps = defaultDeps()): Promise<Response> {
  const body = await readBody(req, false);
  if (body.kind === 'refused') return json({ ok: false, code: 'invalid_email' }, body.response.status);
  const { email, team, first, website } = body.raw;
  const teamSize = TEAM_SIZES.find((t) => t.label === team)?.value;
  const raw = { email, team_size: teamSize, build_first: first, website };
  const out = await processSubmission(raw, { requireTiming: false, checkTurnstile: false, token: null, ip: clientIp(req) }, deps);
  switch (out.status) {
    case 'joined':
    case 'already':
      return json({ ok: true, already: out.status === 'already' }, 200);
    case 'invalid':
      return json({ ok: false, code: 'invalid_email' }, 400);
    case 'slow_down':
      return json({ ok: false, code: 'rate_limited' }, 429);
    default:
      return json({ ok: false, code: 'store_failed' }, 502);
  }
}
