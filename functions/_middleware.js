// Middleware: roda antes de tudo. Sem cookie válido, nada passa — nem o HTML,
// nem o proxy /pb. É isso que impede alguém de pular a trava chamando a API direto.
import { isValid, readToken, loginPage } from './_lib/auth.js';

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const path = url.pathname;

  // Tela de login e o próprio endpoint de login precisam ficar livres.
  if (path === '/api/login') {
    if (request.method === 'GET') {
      return new Response(loginPage(url.searchParams.has('erro')), {
        status: 401,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    return next();
  }

  if (await isValid(env.AUTH_SECRET, readToken(request.headers.get('Cookie')))) {
    return next();
  }

  // Sem sessão: API responde 401, navegação recebe a tela de login.
  if (path.startsWith('/pb/') || path.startsWith('/api/')) {
    return new Response(JSON.stringify({ status: 401, message: 'Não autorizado' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(loginPage(false), {
    status: 401,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
