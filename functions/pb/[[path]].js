// Proxy para o PocketBase: a credencial fica no secret do Pages, nunca no navegador.
// Só a coleção `projetos` é acessível — qualquer outro caminho é 404.
const ALLOWED = /^api\/collections\/projetos\/records(\/[A-Za-z0-9_-]+)?$/;
const METHODS = ['GET', 'POST', 'PATCH', 'DELETE'];

// Token em cache por isolate, renovado antes de expirar.
let cache = { token: null, exp: 0 };

async function getToken(env) {
  if (cache.token && Date.now() < cache.exp) return cache.token;
  const res = await fetch(`${env.POCKETBASE_URL}/api/collections/_superusers/auth-with-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identity: env.POCKETBASE_ADMIN_EMAIL,
      password: env.POCKETBASE_ADMIN_PASSWORD,
    }),
  });
  if (!res.ok) throw new Error(`auth falhou: HTTP ${res.status}`);
  const { token } = await res.json();
  cache = { token, exp: Date.now() + 10 * 60 * 1000 };
  return token;
}

const reply = (status, message) =>
  new Response(JSON.stringify({ status, message }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export async function onRequest({ request, env, params }) {
  const path = Array.isArray(params.path) ? params.path.join('/') : params.path || '';
  if (!ALLOWED.test(path)) return reply(404, 'Not Found');
  if (!METHODS.includes(request.method)) return reply(405, 'Method Not Allowed');

  const url = new URL(request.url);
  const target = `${env.POCKETBASE_URL}/${path}${url.search}`;
  const body = request.method === 'GET' ? undefined : await request.text();

  const call = async () => {
    const headers = new Headers();
    headers.set('Content-Type', 'application/json');
    headers.set('Authorization', await getToken(env));
    return fetch(target, { method: request.method, headers, body });
  };

  let res = await call();
  // Token expirado no meio do caminho: renova uma vez.
  if (res.status === 401 || res.status === 403) {
    cache = { token: null, exp: 0 };
    res = await call();
  }

  return new Response(res.body, {
    status: res.status,
    headers: { 'Content-Type': 'application/json' },
  });
}
