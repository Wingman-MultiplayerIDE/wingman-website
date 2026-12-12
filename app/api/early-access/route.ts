// POST /api/early-access: the previous release's sign-up path. Tabs opened before this release
// still post here, so it forwards to the waitlist (same checks, same store) and answers in the old
// shape. Remove a week after the waitlist release is live (DESIGN.md, Waitlist).
import { handleLegacyEarlyAccess } from '@/lib/waitlist/server';

export async function POST(request: Request) {
  return handleLegacyEarlyAccess(request);
}
