// Early-access sign-ups ("Save a seat"). Server only (imported by app/api/early-access). Two stores:
//   LEADS_STORE=csv    → appends to a CSV file you can open in Excel (LEADS_CSV_PATH, default
//                        .data/early-access.csv). For a machine you run yourself: a serverless
//                        host (Vercel) has no lasting disk.
//   LEADS_STORE=sheet  → posts to a Google Apps Script web app that appends a row to your Google
//                        Sheet (LEADS_SHEET_WEBHOOK + LEADS_SHEET_SECRET). Setup: docs/early-access.md.
// Nothing is guessed: with no store configured, saving fails with `not_configured` and the
// visitor is told plainly that it did not work.
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export type Lead = { email: string; team: string; first: string; source: string };
export type SaveResult = { ok: true; already: boolean } | { ok: false; code: 'not_configured' | 'store_failed' };

const TEAM_SIZES = ['Just me', '2–5', '6–20', '21+'] as const;
export const teamSizes = TEAM_SIZES;

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

/** Validates and normalises a submission. Returns null when the email is not usable. */
export function parseLead(input: Record<string, unknown>): Lead | null {
  const email = String(input.email ?? '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return null;
  const team = TEAM_SIZES.includes(String(input.team) as (typeof TEAM_SIZES)[number]) ? String(input.team) : '';
  const first = String(input.first ?? '').replace(/\s+/g, ' ').trim().slice(0, 280);
  const source = String(input.source ?? '').replace(/[^\w/-]/g, '').slice(0, 40);
  return { email, team, first, source };
}

// ── CSV ──────────────────────────────────────────────────────────────────────────────────────
const HEADER = 'submitted_at,email,team_size,building_first,page\n';
/** One CSV cell; a leading = + - @ is neutralised so Excel never runs it as a formula. */
const cell = (v: string) => {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
let queue: Promise<unknown> = Promise.resolve();

async function saveCsv(lead: Lead): Promise<SaveResult> {
  const file = path.resolve(process.cwd(), process.env.LEADS_CSV_PATH || '.data/early-access.csv');
  const run = async (): Promise<SaveResult> => {
    await mkdir(path.dirname(file), { recursive: true });
    let existing = '';
    try {
      existing = await readFile(file, 'utf8');
    } catch {}
    // one row per email: a second sign-up is acknowledged, not duplicated
    if (existing.split('\n').some((row) => row.split(',')[1] === cell(lead.email))) return { ok: true, already: true };
    const row = [new Date().toISOString(), lead.email, lead.team, lead.first, lead.source].map(cell).join(',') + '\n';
    // the BOM makes Excel read the file as UTF-8 (en dashes, names)
    await appendFile(file, (existing ? '' : '﻿' + HEADER) + row, 'utf8');
    return { ok: true, already: false };
  };
  const p = queue.then(run, run); // writes never interleave
  queue = p.catch(() => {});
  return p;
}

// ── Google Sheet (Apps Script web app) ────────────────────────────────────────────────────────
async function saveSheet(lead: Lead): Promise<SaveResult> {
  const url = process.env.LEADS_SHEET_WEBHOOK;
  const secret = process.env.LEADS_SHEET_SECRET;
  if (!url || !secret) {
    console.error('[early-access] LEADS_STORE=sheet but LEADS_SHEET_WEBHOOK or LEADS_SHEET_SECRET is missing');
    return { ok: false, code: 'not_configured' };
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, ...lead }),
    redirect: 'follow', // Apps Script answers through one redirect
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => null)) as { ok?: boolean; already?: boolean; error?: string } | null;
  if (!res.ok || !data?.ok) {
    console.error('[early-access] sheet webhook refused the row:', res.status, data?.error ?? 'no JSON body');
    return { ok: false, code: 'store_failed' };
  }
  return { ok: true, already: !!data.already };
}

export async function saveLead(lead: Lead): Promise<SaveResult> {
  const store = process.env.LEADS_STORE;
  try {
    if (store === 'csv') return await saveCsv(lead);
    if (store === 'sheet') return await saveSheet(lead);
  } catch (e) {
    console.error('[early-access] saving failed:', e instanceof Error ? e.message : e);
    return { ok: false, code: 'store_failed' };
  }
  console.error('[early-access] LEADS_STORE is not set (csv or sheet); nothing was saved');
  return { ok: false, code: 'not_configured' };
}
