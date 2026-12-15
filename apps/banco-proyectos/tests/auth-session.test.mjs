import test from 'node:test';
import assert from 'node:assert/strict';
import { isInstitutionalEmail } from '../src/lib/auth/institutional.js';
import { createAuthSession } from '../src/lib/auth/session.js';

test('isInstitutionalEmail accepts only name@unimayor.edu.co (any case) and rejects lookalikes, subdomains and malformed addresses', () => {
    assert.equal(isInstitutionalEmail('ana@unimayor.edu.co'), true);
    assert.equal(isInstitutionalEmail('Ana.Perez@UniMayor.edu.co'), true);
    for (const bad of ['ana@gmail.com', 'ana@unimayor.edu.co.evil.com', 'ana@evilunimayor.edu.co', 'ana@mail.unimayor.edu.co',
        'a@b@unimayor.edu.co', '@unimayor.edu.co', ' ana@unimayor.edu.co', '', null, undefined, 42]) {
        assert.equal(isInstitutionalEmail(bad), false, String(bad));
    }
});

/** Fake of the Firebase adapter: records calls; `users` is the registry; `emit` plays an auth state change. */
function fakeAdapter({ users = {}, failOn } = {}) {
    const calls = [];
    let listener = () => {};
    const adapter = {
        calls, users,
        onAuthStateChanged: (cb) => { listener = cb; return () => {}; },
        emit: (fbUser) => listener(fbUser),
        signInWithGoogle: async () => { calls.push('signIn'); if (failOn === 'popup') throw Object.assign(new Error('x'), { code: 'auth/popup-closed-by-user' }); },
        signOut: async () => { calls.push('signOut'); listener(null); },
        getUserDoc: async (uid) => { calls.push(`get ${uid}`); if (failOn === 'get') throw new Error('offline'); return users[uid] ?? null; },
        createUserDoc: async (uid, data) => { calls.push(`create ${uid}`); users[uid] = data; },
        touchUserDoc: async (uid) => { calls.push(`touch ${uid}`); },
    };
    return adapter;
}
const person = (email, extra = {}) => ({ uid: 'u1', email, displayName: 'Ana Pérez', photoURL: null, emailVerified: true, ...extra });
const settle = () => new Promise((r) => setTimeout(r, 0));

test('with no Firebase user the session is anonymous', async () => {
    const adapter = fakeAdapter();
    const session = createAuthSession(adapter);
    assert.equal(session.getState().status, 'loading');
    session.start(); adapter.emit(null); await settle();
    assert.equal(session.getState().status, 'anon');
});

test('a new institutional account registers itself once and becomes ready', async () => {
    const adapter = fakeAdapter();
    const session = createAuthSession(adapter);
    session.start(); adapter.emit(person('ana@unimayor.edu.co')); await settle();
    assert.equal(session.getState().status, 'ready');
    assert.equal(session.getState().user.email, 'ana@unimayor.edu.co');
    assert.deepEqual(adapter.calls, ['get u1', 'create u1']);
    assert.deepEqual(adapter.users.u1, { email: 'ana@unimayor.edu.co', name: 'Ana Pérez' });
});

test('a returning user only refreshes its last login', async () => {
    const adapter = fakeAdapter({ users: { u1: { email: 'ana@unimayor.edu.co', name: 'Ana' } } });
    const session = createAuthSession(adapter);
    session.start(); adapter.emit(person('ana@unimayor.edu.co')); await settle();
    assert.equal(session.getState().status, 'ready');
    assert.deepEqual(adapter.calls, ['get u1', 'touch u1']);
});

test('a non-institutional or unverified account is signed out and never registered', async () => {
    for (const fbUser of [person('ana@gmail.com'), person('ana@unimayor.edu.co', { emailVerified: false })]) {
        const adapter = fakeAdapter();
        const session = createAuthSession(adapter);
        session.start(); adapter.emit(fbUser); await settle();
        assert.equal(session.getState().status, 'denied');
        assert.ok(adapter.calls.includes('signOut'));
        assert.ok(!adapter.calls.some((c) => c.startsWith('create') || c.startsWith('get')));
    }
});

test('a failure while registering is reported as an error, not as access', async () => {
    const adapter = fakeAdapter({ failOn: 'get' });
    const session = createAuthSession(adapter);
    session.start(); adapter.emit(person('ana@unimayor.edu.co')); await settle();
    assert.equal(session.getState().status, 'error');
    assert.equal(session.getState().user, null);
});

test('signing out returns to anonymous; closing the Google popup is not an error', async () => {
    const adapter = fakeAdapter();
    const session = createAuthSession(adapter);
    session.start(); adapter.emit(person('ana@unimayor.edu.co')); await settle();
    await session.signOut(); await settle();
    assert.equal(session.getState().status, 'anon');
    const quiet = createAuthSession(fakeAdapter({ failOn: 'popup' }));
    quiet.start(); await quiet.signIn();
    assert.notEqual(quiet.getState().status, 'error');
});

test('subscribers are notified of every state change and can unsubscribe', async () => {
    const adapter = fakeAdapter();
    const session = createAuthSession(adapter);
    const seen = [];
    const off = session.subscribe(() => seen.push(session.getState().status));
    session.start(); adapter.emit(null); await settle();
    off(); adapter.emit(person('ana@unimayor.edu.co')); await settle();
    assert.deepEqual(seen, ['anon']);
});

test('a popup closed before finishing leaves the visitor anonymous with a notice and the code, not an error', async () => {
    const adapter = fakeAdapter({ failOn: 'popup' });
    const session = createAuthSession(adapter);
    session.start();
    adapter.emit(null);
    await settle();
    await session.signIn();
    const state = session.getState();
    assert.equal(state.status, 'anon');
    assert.equal(state.notice, 'popup-closed');
    assert.equal(state.code, 'auth/popup-closed-by-user');
});
