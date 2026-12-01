import { gateway } from 'ai';
import { getActor } from '@/auth/current';
import { isSameOrigin } from '@/auth/origin';
import { countVoicePreview } from '@/auth/throttle';
import { can } from '@/policy/can';

/**
 * Mints the short-lived token for a voice sample in the scenario editor (managers and approvers
 * only). Like the call's token route, the gateway key stays on the server. Each sample is counted
 * against an hourly allowance per person, because each one is paid for.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403 });
  const actor = await getActor();
  if (!actor) return Response.json({ error: 'Not signed in' }, { status: 401 });
  if (!can(actor, 'scenarios.manage')) return Response.json({ error: 'Forbidden' }, { status: 403 });

  if (!(await countVoicePreview(actor.userId))) {
    return Response.json({ error: 'You have played a lot of voice samples in the last hour. Try again later.' }, { status: 429 });
  }

  try {
    const token = await gateway.experimental_realtime.getToken({
      model: process.env.REALTIME_MODEL || 'openai/gpt-realtime-2.1',
      expiresAfterSeconds: 60,
    });
    return Response.json(token, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('Realtime token mint failed (voice sample)', err);
    return Response.json({ error: 'Could not play the sample' }, { status: 502 });
  }
}
