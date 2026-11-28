// Pruebas de la parte criptográfica de RSO: npm test (Node quita los tipos, sin compilar).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';

import { challengeOf, openHandoff, readState, sealHandoff, signState, toB64url } from '../src/rso.ts';

const SECRET = 'secreto-de-prueba';
const NOW = 1_800_000_000;
const verifier = toB64url(crypto.getRandomValues(new Uint8Array(32)));
const account = { puuid: 'p'.repeat(78), gameName: 'Clona', tagLine: 'RSO', platform: 'la1' };

test('el challenge es SHA-256 en base64url, como en PKCE', async () => {
  assert.equal(await challengeOf(verifier), createHash('sha256').update(verifier).digest('base64url'));
  assert.match(await challengeOf(verifier), /^[A-Za-z0-9_-]{43}$/);
});

test('state: vale si lo firmó el Worker, no venció y vuelve a una dirección permitida', async () => {
  const c = await challengeOf(verifier);
  const state = await signState(SECRET, { c, r: 'mimain://rso', e: NOW + 600 });
  assert.deepEqual(await readState(SECRET, state, NOW), { c, r: 'mimain://rso', e: NOW + 600 });

  assert.equal(await readState('otro-secreto', state, NOW), null, 'firma de otro secreto');
  assert.equal(await readState(SECRET, state, NOW + 601), null, 'vencido');
  const [body, sig] = state.split('.');
  assert.equal(await readState(SECRET, `${body}x.${sig}`, NOW), null, 'cuerpo alterado');
  assert.equal(await readState(SECRET, 'basura', NOW), null);

  const evil = await signState(SECRET, { c, r: 'https://evil.example/rso', e: NOW + 600 });
  assert.equal(await readState(SECRET, evil, NOW), null, 'dirección de vuelta no permitida');
  for (const r of ['exp://192.168.1.5:8081/--/rso', 'http://localhost:8081/rso']) {
    assert.ok(await readState(SECRET, await signState(SECRET, { c, r, e: NOW + 600 }), NOW), r);
  }
});

test('paquete: solo lo abre quien tiene el verifier, y vence', async () => {
  const blob = await sealHandoff(SECRET, account, await challengeOf(verifier), NOW);
  assert.deepEqual(await openHandoff(SECRET, blob, verifier, NOW + 10), { ok: true, account });

  const other = toB64url(crypto.getRandomValues(new Uint8Array(32)));
  assert.deepEqual(await openHandoff(SECRET, blob, other, NOW), { ok: false, reason: 'mismatch' });
  assert.deepEqual(await openHandoff(SECRET, blob, verifier, NOW + 301), { ok: false, reason: 'expired' });
  assert.deepEqual(await openHandoff('otro-secreto', blob, verifier, NOW), { ok: false, reason: 'invalid' });

  const flipped = blob.slice(0, -2) + (blob.at(-2) === 'A' ? 'B' : 'A') + blob.at(-1);
  assert.deepEqual(await openHandoff(SECRET, flipped, verifier, NOW), { ok: false, reason: 'invalid' });
  assert.deepEqual(await openHandoff(SECRET, 'corto', verifier, NOW), { ok: false, reason: 'invalid' });
  assert.deepEqual(await openHandoff(SECRET, blob, 'corto', NOW), { ok: false, reason: 'invalid' });
});

test('cada paquete es distinto aunque la cuenta sea la misma', async () => {
  const c = await challengeOf(verifier);
  assert.notEqual(await sealHandoff(SECRET, account, c, NOW), await sealHandoff(SECRET, account, c, NOW));
});
