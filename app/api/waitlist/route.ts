// POST /api/waitlist: one /soon sign-up, sent to the waitlist webhook (lib/waitlist/server.ts).
// Only POST is exported, so any other method gets a 405 from Next.
import { handleWaitlist } from '@/lib/waitlist/server';

export async function POST(request: Request) {
  return handleWaitlist(request);
}
