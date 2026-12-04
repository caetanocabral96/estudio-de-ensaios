// POST /api/login — valida a senha contra o secret e emite o cookie assinado.
import { COOKIE, MAX_AGE, passwordMatches, makeToken } from '../_lib/auth.js';

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const form = await request.formData();
  const input = String(form.get('password') || '');
  const next = String(form.get('next') || '/');

  if (!(await passwordMatches(env.APP_PASSWORD, input))) {
    return new Response(null, {
      status: 302,
      headers: { Location: '/api/login?erro=1' },
    });
  }

  const exp = Date.now() + MAX_AGE * 1000;
  const token = await makeToken(env.AUTH_SECRET, exp);
  const dest = next.startsWith('/') && !next.startsWith('//') ? next : '/';

  return new Response(null, {
    status: 302,
    headers: {
      Location: dest,
      'Set-Cookie': `${COOKIE}=${token}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}
