import { createHash, timingSafeEqual } from 'node:crypto';

const trustedOrigins = new Set([
  'https://ax-lecture.netlify.app',
  'https://kclock-boop.github.io',
]);

export default async function pocCases(request) {
  const origin = request.headers.get('origin');
  const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });

  if (origin && !trustedOrigins.has(origin)) {
    return new Response(null, { status: 403, headers });
  }
  if (origin) headers.set('Access-Control-Allow-Origin', origin);

  if (request.method === 'OPTIONS') {
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    headers.set('Access-Control-Max-Age', '600');
    return new Response(null, { status: 204, headers });
  }
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers });
  }

  let settings;
  try {
    settings = JSON.parse(Netlify.env.get('AX_LECTURE_POC_CONFIG') ?? 'null');
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 503, headers });
  }
  if (!/^[a-f0-9]{32}$/i.test(settings?.salt ?? '') ||
      !/^[a-f0-9]{64}$/i.test(settings?.passwordHash ?? '') ||
      !Array.isArray(settings?.cases)) {
    return Response.json({ error: 'unavailable' }, { status: 503, headers });
  }

  const input = await request.json().catch(() => null);
  if (typeof input?.password !== 'string' || input.password.length !== 4 || !/^\d+$/.test(input.password)) {
    return Response.json({ error: 'invalid_password' }, { status: 401, headers });
  }
  const submitted = createHash('sha256').update(`${settings.salt}:${input.password}`).digest();
  const expected = Buffer.from(settings.passwordHash, 'hex');
  if (!timingSafeEqual(submitted, expected)) {
    return Response.json({ error: 'invalid_password' }, { status: 401, headers });
  }

  return Response.json({ cases: settings.cases }, { headers });
}

export const config = {
  path: '/api/poc-cases',
  method: ['OPTIONS', 'POST'],
  rateLimit: { windowLimit: 100, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
