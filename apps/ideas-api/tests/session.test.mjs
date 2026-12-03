import test from 'node:test';
import assert from 'node:assert/strict';
import { signSession, verifySession } from '../src/session.js';

const SECRET = 'a'.repeat(40);
const NOW = 1_700_000_000_000;

test('a signed session verifies and returns its payload', () => {
    const token = signSession({ email: 'ana@unimayor.edu.co' }, SECRET, { now: NOW, ttlSeconds: 60 });
    assert.deepEqual(verifySession(token, SECRET, { now: NOW + 1000 }), { email: 'ana@unimayor.edu.co' });
});

test('an expired session is rejected', () => {
    const token = signSession({ email: 'ana@unimayor.edu.co' }, SECRET, { now: NOW, ttlSeconds: 60 });
    assert.equal(verifySession(token, SECRET, { now: NOW + 61_000 }), null);
});

test('a tampered payload or signature is rejected', () => {
    const token = signSession({ email: 'ana@unimayor.edu.co' }, SECRET, { now: NOW, ttlSeconds: 60 });
    const [body, sig] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ email: 'root@unimayor.edu.co', exp: NOW + 999_999_000 })).toString('base64url');
    assert.equal(verifySession(`${forged}.${sig}`, SECRET, { now: NOW }), null);
    assert.equal(verifySession(`${body}.${sig.slice(0, -2)}AA`, SECRET, { now: NOW }), null);
});

test('a token signed with another secret, or garbage, is rejected', () => {
    const token = signSession({ email: 'ana@unimayor.edu.co' }, 'b'.repeat(40), { now: NOW, ttlSeconds: 60 });
    assert.equal(verifySession(token, SECRET, { now: NOW }), null);
    for (const bad of ['', 'x', 'a.b.c', undefined, null, 42]) assert.equal(verifySession(bad, SECRET, { now: NOW }), null);
});
