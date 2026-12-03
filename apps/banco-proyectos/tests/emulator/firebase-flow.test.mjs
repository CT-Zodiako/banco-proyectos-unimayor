// End-to-end check of the REAL Firebase adapter + session + rules against the local Auth and Firestore emulators.
// Run it with `npm run test:integration` in /firebase (it starts the emulators; needs Java 11+). Not part of `npm test`.
import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { getApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, signInWithCredential, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { createFirebaseAdapter } from '../../src/lib/firebase/adapter.js';
import { createAuthSession } from '../../src/lib/auth/session.js';
import { createBankLoader } from '../../src/lib/banks.js';

const PROJECT = 'demo-banco-proyectos';
const config = { apiKey: 'fake-key', authDomain: 'demo.firebaseapp.com', projectId: PROJECT, appId: '1:1:web:1' };
const emulator = { authUrl: 'http://127.0.0.1:9099', firestoreHost: '127.0.0.1', firestorePort: 8089 };

let env; let adapter; let session; let banks;
const waitFor = (predicate, label) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => { off(); reject(new Error(`timeout waiting for ${label}; state: ${JSON.stringify(session.getState())}`)); }, 10_000);
    const check = () => { if (predicate(session.getState())) { clearTimeout(timer); off(); resolve(session.getState()); } };
    const off = session.subscribe(check);
    check();
});
// The Auth emulator accepts an unsigned «Google» credential whose id token is a JSON with the claims.
const signInAs = (sub, email, emailVerified = true) => signInWithCredential(
    getAuth(getApp()), GoogleAuthProvider.credential(JSON.stringify({ sub, email, email_verified: emailVerified, name: `Name ${sub}` })),
);
const userDoc = async (uid) => {
    let found = null;
    await env.withSecurityRulesDisabled(async (ctx) => {
        const snap = await getDoc(doc(ctx.firestore(), 'users', uid));
        found = snap.exists() ? snap.data() : null;
    });
    return found;
};
const allUsers = async () => {
    let ids = [];
    await env.withSecurityRulesDisabled(async (ctx) => { ids = (await getDocs(collection(ctx.firestore(), 'users'))).docs.map((d) => d.id); });
    return ids;
};

before(async () => {
    env = await initializeTestEnvironment({
        projectId: PROJECT,
        firestore: { rules: readFileSync(new URL('../../../../firebase/firestore.rules', import.meta.url), 'utf8'), host: emulator.firestoreHost, port: emulator.firestorePort },
    });
    adapter = await createFirebaseAdapter(config, emulator);
    session = createAuthSession(adapter);
    banks = createBankLoader((name) => adapter.readCollection(name));
    session.start();
});
after(async () => { await signOut(getAuth(getApp())); await env.cleanup(); });
beforeEach(async () => {
    await signOut(getAuth(getApp()));
    await env.clearFirestore();
    banks.reset();
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'patentes/lote_01'), { items: [{ id: 'SBC-1', titulo: 'Idea de prueba' }] }));
    // «denied» is sticky until the next sign-in attempt (so the page can explain it), so it also counts as signed out here.
    await waitFor((s) => s.status === 'anon' || s.status === 'denied', 'signed out');
});

const denied = (promise) => assert.rejects(promise, (err) => /permission|insufficient/i.test(`${err.code} ${err.message}`));

describe('real adapter + rules + session on the emulators', () => {
    it('a visitor without a session reads nothing', async () => {
        await denied(adapter.readCollection('patentes'));
        await denied(adapter.readCollection('proyectos'));
    });

    it('an institutional account registers itself, then reads the banks', async () => {
        await signInAs('ana', 'ana@unimayor.edu.co');
        const state = await waitFor((s) => s.status === 'ready', 'ready');
        assert.equal(state.user.email, 'ana@unimayor.edu.co');
        const registered = await userDoc(state.user.uid);
        assert.equal(registered.email, 'ana@unimayor.edu.co');
        assert.ok(registered.createdAt && registered.lastLoginAt);
        assert.deepEqual((await banks.load('patentes')).map((i) => i.id), ['SBC-1']);
    });

    it('a returning user keeps its creation time and refreshes the last login', async () => {
        await signInAs('luis', 'luis@unimayor.edu.co');
        const first = await waitFor((s) => s.status === 'ready', 'ready 1');
        const before = await userDoc(first.user.uid);
        await signOut(getAuth(getApp()));
        await waitFor((s) => s.status === 'anon', 'anon');
        await new Promise((r) => setTimeout(r, 50));
        await signInAs('luis', 'luis@unimayor.edu.co');
        await waitFor((s) => s.status === 'ready', 'ready 2');
        const after = await userDoc(first.user.uid);
        assert.deepEqual(after.createdAt, before.createdAt);
        assert.ok(after.lastLoginAt.toMillis() > before.lastLoginAt.toMillis());
    });

    it('a non-institutional Google account is refused, signed out, not registered and reads nothing', async () => {
        await signInAs('ext', 'ext@gmail.com');
        await waitFor((s) => s.status === 'denied', 'denied');
        await waitFor(() => getAuth(getApp()).currentUser === null, 'sign out of the rejected account');
        assert.deepEqual(await allUsers(), []);
        await denied(adapter.readCollection('patentes'));
    });

    it('lookalike domains and unverified institutional emails are refused too', async () => {
        for (const [sub, email, verified] of [['l1', 'ana@unimayor.edu.co.evil.com', true], ['l2', 'ana@mail.unimayor.edu.co', true], ['l3', 'bea@unimayor.edu.co', false]]) {
            await signInAs(sub, email, verified);
            await waitFor((s) => s.status === 'denied', `denied ${email}`);
            await denied(adapter.readCollection('patentes'));
            assert.deepEqual(await allUsers(), []);
        }
    });

    it('signing out closes the banks again', async () => {
        await signInAs('eva', 'eva@unimayor.edu.co');
        await waitFor((s) => s.status === 'ready', 'ready');
        await signOut(getAuth(getApp()));
        await waitFor((s) => s.status === 'anon', 'anon');
        banks.reset();
        await denied(banks.load('patentes'));
    });
});
