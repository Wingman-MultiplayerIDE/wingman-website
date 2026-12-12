// POST /api/early-access — saves one "Save a seat" sign-up (lib/leads.ts picks the store).
// Answers with a stable code the page turns into copy: ok | invalid_email | rate_limited |
// not_configured | store_failed. Bots that fill the hidden field get an ok and are dropped.
import { parseLead, saveLead } from '@/lib/leads';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function limited(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear(); // keep the in-memory table small
  return recent.length > MAX_PER_WINDOW;
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, code: 'invalid_email' }, { status: 400 });
  }
  // honeypot: a field people never see
  if (String(body.website ?? '').trim()) return Response.json({ ok: true, already: false });

  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'local';
  if (limited(ip)) return Response.json({ ok: false, code: 'rate_limited' }, { status: 429 });

  const lead = parseLead(body);
  if (!lead) return Response.json({ ok: false, code: 'invalid_email' }, { status: 400 });

  const result = await saveLead(lead);
  if (!result.ok) return Response.json(result, { status: result.code === 'not_configured' ? 503 : 502 });
  return Response.json(result);
}
