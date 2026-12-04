// Autenticação da trava de senha. Tudo verificável no servidor: o cliente
// nunca vê a senha, só um cookie assinado que ele não consegue forjar.
export const COOKIE = 'ea_auth';
export const MAX_AGE = 60 * 60 * 24 * 30; // 30 dias

const enc = new TextEncoder();

function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data))));
}

async function sha256(s) {
  return b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))));
}

// Comparação de custo constante, sobre hashes de tamanho fixo (não vaza tamanho),
// pra não dar pra descobrir a senha medindo tempo de resposta.
function equal(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1));
  return diff === 0;
}

export async function passwordMatches(stored, input) {
  if (!stored) return false;
  return equal(await sha256(input), await sha256(stored));
}

export async function makeToken(secret, exp) {
  return `${exp}.${await hmac(secret, String(exp))}`;
}

export async function isValid(secret, token) {
  if (!secret || !token) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return equal(sig, await hmac(secret, exp));
}

export function readToken(cookieHeader) {
  const m = (cookieHeader || '').match(/(?:^|;\s*)ea_auth=([^;]+)/);
  return m ? m[1] : '';
}

export function loginPage(erro) {
  return `<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Estúdio de Ensaios — Acesso</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
       background:#f8fafc;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;padding:24px}
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:32px;width:100%;
        max-width:380px;box-shadow:0 10px 30px rgba(15,23,42,.06)}
  h1{font-size:19px;margin:0 0 6px;color:#0f172a}
  p{font-size:14px;color:#64748b;margin:0 0 22px;line-height:1.45}
  label{display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:7px}
  input{width:100%;padding:11px 13px;font-size:15px;border:1px solid #cbd5e1;border-radius:9px;
        outline:none;transition:border-color .15s,box-shadow .15s}
  input:focus{border-color:#f97316;box-shadow:0 0 0 3px rgba(249,115,22,.15)}
  button{width:100%;margin-top:16px;padding:12px;font-size:15px;font-weight:600;color:#fff;
         background:#f97316;border:0;border-radius:9px;cursor:pointer;transition:background .15s}
  button:hover{background:#ea580c}
  .erro{margin-top:16px;padding:10px 12px;font-size:13px;color:#b91c1c;background:#fef2f2;
        border:1px solid #fecaca;border-radius:8px}
</style></head>
<body>
  <form class="card" method="POST" action="/api/login">
    <h1>Estúdio de Ensaios</h1>
    <p>Este espaço é protegido. Informe a senha de acesso.</p>
    <label for="password">Senha</label>
    <input id="password" name="password" type="password" autocomplete="current-password"
           autofocus required>
    <button type="submit">Entrar</button>
    ${erro ? '<div class="erro">Senha incorreta. Tente novamente.</div>' : ''}
  </form>
</body></html>`;
}
