#!/usr/bin/env node
/**
 * Riot simulado para probar «Entrar con Riot» en local, sin credenciales reales.
 *
 *   npm run mock-riot          (puerto 8790)
 *   npx wrangler dev --var RSO_CLIENT_ID:mimain-local --var RSO_CLIENT_SECRET:secreto-local \
 *     --var RSO_AUTH_URL:http://localhost:8790 --var RSO_API_URL:http://localhost:8790
 *
 * Imita lo que usa el proxy: /authorize (con botones Permitir y Rechazar), /token,
 * /userinfo y /riot/account/v1/accounts/me. Revisa client_id, secreto, redirect_uri y
 * que cada código se use una sola vez, como haría Riot.
 */
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

const PORT = Number(process.env.PORT ?? 8790);
const CLIENT_ID = 'mimain-local';
const CLIENT_SECRET = 'secreto-local';
const ACCOUNT = { puuid: `mock-${'0123456789abcdef'.repeat(4)}`, gameName: 'Clona Prueba', tagLine: 'RSO' };

const codes = new Map(); // código → redirect_uri
const tokens = new Set();

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};
const bearer = (req) => tokens.has((req.headers.authorization ?? '').replace(/^Bearer /, ''));

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  console.log(req.method, url.pathname);

  if (req.method === 'GET' && url.pathname === '/authorize') {
    const q = url.searchParams;
    const scopes = (q.get('scope') ?? '').split(' ');
    if (q.get('client_id') !== CLIENT_ID || q.get('response_type') !== 'code' || !q.get('redirect_uri') || !q.get('state')) {
      return send(res, 400, { error: 'invalid_request' });
    }
    if (!scopes.includes('openid') || !scopes.includes('cpid')) return send(res, 400, { error: 'invalid_scope' });
    const code = randomBytes(16).toString('hex');
    codes.set(code, q.get('redirect_uri'));
    const back = new URL(q.get('redirect_uri'));
    const allow = new URL(back);
    allow.search = new URLSearchParams({ code, state: q.get('state') }).toString();
    const deny = new URL(back);
    deny.search = new URLSearchParams({ error: 'access_denied', state: q.get('state') }).toString();
    return send(
      res,
      200,
      `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Riot simulado</title>
<body style="font:16px system-ui;padding:24px"><h1>Riot simulado</h1>
<p>MiMain quiere saber tu Riot ID y tu servidor. Cuenta de prueba: <b>${esc(ACCOUNT.gameName)}#${esc(ACCOUNT.tagLine)}</b></p>
<p><a id="allow" href="${esc(allow)}">Permitir</a> · <a id="deny" href="${esc(deny)}">Rechazar</a></p></body>`,
      'text/html',
    );
  }

  if (req.method === 'POST' && url.pathname === '/token') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = new URLSearchParams(raw);
    const expected = `Basic ${Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64')}`;
    if (req.headers.authorization !== expected) return send(res, 401, { error: 'invalid_client' });
    const code = body.get('code');
    if (body.get('grant_type') !== 'authorization_code' || !codes.has(code) || codes.get(code) !== body.get('redirect_uri')) {
      return send(res, 400, { error: 'invalid_grant' });
    }
    codes.delete(code); // un solo uso
    const token = randomBytes(24).toString('hex');
    tokens.add(token);
    return send(res, 200, { access_token: token, token_type: 'Bearer', expires_in: 3600, scope: 'openid cpid' });
  }

  if (req.method === 'GET' && url.pathname === '/userinfo') {
    return bearer(req) ? send(res, 200, { sub: 'mock-sub', cpid: 'LA1' }) : send(res, 401, { error: 'invalid_token' });
  }

  if (req.method === 'GET' && url.pathname === '/riot/account/v1/accounts/me') {
    return bearer(req) ? send(res, 200, ACCOUNT) : send(res, 401, { status: { status_code: 401 } });
  }

  send(res, 404, { error: 'not_found' });
}).listen(PORT, () => console.log(`Riot simulado en http://localhost:${PORT}`));
