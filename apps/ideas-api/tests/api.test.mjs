import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createMemoryStore } from '../src/memoryStore.js';

const SECRET = 's'.repeat(40);
const IDEAS = [{ id: 'SBC-1', titulo: 'Idea de prueba', proteccion: 'Patente de invención' }];
const GOOD = { email: 'ana@unimayor.edu.co', email_verified: true, hd: 'unimayor.edu.co', name: 'Ana Pérez' };

async function start({ now = () => 1_700_000_000_000, claims = { good: GOOD } } = {}) {
    const store = createMemoryStore({ ideas: IDEAS });
    const verifyToken = async (token) => {
        if (!claims[token]) throw new Error('bad token');
        return claims[token];
    };
    const config = { sessionSecret: SECRET, allowedDomain: 'unimayor.edu.co', cookieSecure: false, sessionTtlSeconds: 3600, googleClientId: 'cid' };
    const server = createApp({ config, verifyToken, store, now }).listen(0);
    const base = `http://127.0.0.1:${server.address().port}`;
    const call = (path, { cookie, method = 'GET', body } = {}) => fetch(base + path, {
        method, redirect: 'manual',
        headers: { ...(cookie ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    const login = async (credential = 'good') => {
        const res = await call('/api/auth/google', { method: 'POST', body: { credential } });
        const cookie = (res.headers.get('set-cookie') || '').split(';')[0];
        return { res, cookie };
    };
    return { store, call, login, port: server.address().port, close: () => server.close() };
}

test('the ideas are not served without a session', async () => {
    const t = await start();
    try {
        const res = await t.call('/api/ideas');
        assert.equal(res.status, 401);
        assert.deepEqual(await res.json(), { error: 'login_required' });
        assert.equal((await t.call('/api/auth/me')).status, 401);
    } finally { t.close(); }
});

test('a valid institutional login registers the user, sets a hardened cookie and unlocks the ideas', async () => {
    const t = await start();
    try {
        const { res, cookie } = await t.login();
        assert.equal(res.status, 200);
        const body = await res.json();
        assert.equal(body.registered, true);
        assert.equal(body.user.email, 'ana@unimayor.edu.co');
        const flags = res.headers.get('set-cookie');
        assert.match(flags, /HttpOnly/i);
        assert.match(flags, /SameSite=Lax/i);
        assert.match(flags, /Path=\//);
        assert.deepEqual(t.store.users().map((u) => u.email), ['ana@unimayor.edu.co']);
        const me = await t.call('/api/auth/me', { cookie });
        assert.equal(me.status, 200);
        assert.equal((await me.json()).user.email, 'ana@unimayor.edu.co');
        const ideas = await t.call('/api/ideas', { cookie });
        assert.equal(ideas.status, 200);
        assert.deepEqual((await ideas.json()).ideas, IDEAS);
        assert.match(ideas.headers.get('cache-control'), /no-store/);
    } finally { t.close(); }
});

test('a second login does not register again and refreshes the last login', async () => {
    let clock = 1_700_000_000_000;
    const t = await start({ now: () => clock });
    try {
        await t.login();
        clock += 5000;
        const { res } = await t.login();
        assert.equal((await res.json()).registered, false);
        const [u] = t.store.users();
        assert.equal(t.store.users().length, 1);
        assert.ok(u.lastLoginAt > u.createdAt);
    } finally { t.close(); }
});

test('an account outside @unimayor.edu.co is refused: no cookie, nothing registered, ideas stay locked', async () => {
    const t = await start({ claims: {
        gmail: { email: 'ana@gmail.com', email_verified: true },
        fakehd: { email: 'ana@gmail.com', email_verified: true, hd: 'unimayor.edu.co' },
        look: { email: 'ana@unimayor.edu.co.evil.com', email_verified: true, hd: 'unimayor.edu.co' },
        unverified: { ...GOOD, email_verified: false },
    } });
    try {
        for (const credential of ['gmail', 'fakehd', 'look', 'unverified']) {
            const { res, cookie } = await t.login(credential);
            assert.equal(res.status, 403, credential);
            assert.equal(cookie, '');
            assert.deepEqual(await res.json(), { error: 'institutional_account_required' });
        }
        assert.equal(t.store.users().length, 0);
    } finally { t.close(); }
});

test('an invalid Google token is a 401 and a missing credential a 400', async () => {
    const t = await start();
    try {
        assert.equal((await t.login('nope')).res.status, 401);
        const res = await t.call('/api/auth/google', { method: 'POST', body: {} });
        assert.equal(res.status, 400);
        assert.equal(t.store.users().length, 0);
    } finally { t.close(); }
});

test('logout clears the cookie; a tampered or expired cookie gives no access', async () => {
    let clock = 1_700_000_000_000;
    const t = await start({ now: () => clock });
    try {
        const { cookie } = await t.login();
        const out = await t.call('/api/auth/logout', { method: 'POST', cookie });
        assert.equal(out.status, 204);
        assert.match(out.headers.get('set-cookie'), /Max-Age=0|Expires=Thu, 01 Jan 1970/i);
        const name = cookie.split('=')[0];
        assert.equal((await t.call('/api/ideas', { cookie: `${name}=${cookie.split('=')[1].slice(0, -3)}xyz` })).status, 401);
        clock += 3601_000;
        assert.equal((await t.call('/api/ideas', { cookie })).status, 401);
    } finally { t.close(); }
});

test('a session of a user that was removed from the registry stops working', async () => {
    const t = await start();
    try {
        const { cookie } = await t.login();
        t.store.removeUser('ana@unimayor.edu.co');
        assert.equal((await t.call('/api/ideas', { cookie })).status, 401);
    } finally { t.close(); }
});

test('a malformed JSON body gets a plain JSON 400, never an HTML page or a stack trace', async () => {
    const t = await start();
    try {
        const base = `http://127.0.0.1:${t.port}`;
        const res = await fetch(`${base}/api/auth/google`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{oops' });
        assert.equal(res.status, 400);
        assert.deepEqual(await res.json(), { error: 'bad_request' });
    } finally { t.close(); }
});

test('the public auth config exposes only the Google client id and the allowed domain', async () => {
    const t = await start();
    try {
        const res = await t.call('/api/auth/config');
        assert.equal(res.status, 200);
        assert.deepEqual(await res.json(), { googleClientId: 'cid', allowedDomain: 'unimayor.edu.co' });
    } finally { t.close(); }
});
