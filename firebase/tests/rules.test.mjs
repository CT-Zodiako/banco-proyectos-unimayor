import { after, before, beforeEach, describe, it } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';

let env;
before(async () => {
    env = await initializeTestEnvironment({
        projectId: 'demo-banco-proyectos',
        firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8089 },
    });
});
after(() => env.cleanup());
beforeEach(async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        await setDoc(doc(db, 'proyectos/indice'), { items: [{ id: 'proj_001' }] });
        await setDoc(doc(db, 'patentes/ideas-iot'), { items: [{ id: 'SBC-1' }] });
        await setDoc(doc(db, 'users/ana'), { email: 'ana@unimayor.edu.co', name: 'Ana', createdAt: new Date(0), lastLoginAt: new Date(0) });
    });
});

const claims = (email, extra = {}) => ({ email, email_verified: true, firebase: { sign_in_provider: 'google.com' }, ...extra });
const as = (uid, email, extra) => env.authenticatedContext(uid, claims(email, extra)).firestore();
const profile = (email) => ({ email, name: 'Ana', createdAt: serverTimestamp(), lastLoginAt: serverTimestamp() });
const register = (uid, email = `${uid}@unimayor.edu.co`) => env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), 'users', uid), { email, name: uid, createdAt: new Date(0), lastLoginAt: new Date(0) }));

describe('the banks need a signed-in, verified, registered @unimayor.edu.co account', () => {
    it('refuses visitors without a session', async () => {
        const db = env.unauthenticatedContext().firestore();
        await assertFails(getDoc(doc(db, 'proyectos/indice')));
        await assertFails(getDoc(doc(db, 'patentes/ideas-iot')));
        await assertFails(getDocs(collection(db, 'proyectos')));
    });

    it('refuses accounts of other domains, lookalikes, subdomains and unverified emails, even if registered', async () => {
        const bad = [
            ['a1', 'ana@gmail.com', {}],
            ['a2', 'ana@unimayor.edu.co.evil.com', {}],
            ['a3', 'ana@evilunimayor.edu.co', {}],
            ['a4', 'ana@mail.unimayor.edu.co', {}],
            ['a5', 'a@b@unimayor.edu.co', {}],
            ['a6', 'ana@unimayor.edu.co', { email_verified: false }],
            ['a7', 'ana@unimayor.edu.co', { firebase: { sign_in_provider: 'password' } }],
        ];
        for (const [uid, email, extra] of bad) {
            await register(uid, email);
            const db = as(uid, email, extra);
            await assertFails(getDoc(doc(db, 'proyectos/indice')));
            await assertFails(getDoc(doc(db, 'patentes/ideas-iot')));
        }
    });

    it('an institutional account that has not registered yet cannot read the banks', async () => {
        const db = as('nuevo', 'nuevo@unimayor.edu.co');
        await assertFails(getDoc(doc(db, 'proyectos/indice')));
        await assertFails(getDoc(doc(db, 'patentes/ideas-iot')));
    });

    it('a registered institutional account reads both banks (get and list), uppercase email included', async () => {
        await register('luis', 'Luis@UniMayor.edu.co');
        const db = as('luis', 'Luis@UniMayor.edu.co');
        await assertSucceeds(getDoc(doc(db, 'proyectos/indice')));
        await assertSucceeds(getDoc(doc(db, 'patentes/ideas-iot')));
        await assertSucceeds(getDocs(collection(db, 'proyectos')));
        await assertSucceeds(getDocs(collection(db, 'patentes')));
    });

    it('nobody writes or deletes the banks from a client, registered or not', async () => {
        await register('luis');
        const db = as('luis', 'luis@unimayor.edu.co');
        await assertFails(setDoc(doc(db, 'proyectos/nuevo'), { items: [] }));
        await assertFails(updateDoc(doc(db, 'patentes/ideas-iot'), { items: [] }));
        await assertFails(deleteDoc(doc(db, 'proyectos/indice')));
    });

    it('any other collection stays closed', async () => {
        await register('luis');
        const db = as('luis', 'luis@unimayor.edu.co');
        await assertFails(getDoc(doc(db, 'secretos/uno')));
        await assertFails(setDoc(doc(db, 'secretos/uno'), { x: 1 }));
    });
});

describe('registration (users/{uid})', () => {
    it('an institutional account registers itself once, with exactly its own data and server time', async () => {
        const db = as('nuevo', 'nuevo@unimayor.edu.co');
        await assertSucceeds(setDoc(doc(db, 'users/nuevo'), profile('nuevo@unimayor.edu.co')));
        await assertSucceeds(getDoc(doc(db, 'users/nuevo')));
    });

    it('refuses registering for someone else, with another email, extra fields or a forged time', async () => {
        const db = as('nuevo', 'nuevo@unimayor.edu.co');
        await assertFails(setDoc(doc(db, 'users/otro'), profile('nuevo@unimayor.edu.co')));
        await assertFails(setDoc(doc(db, 'users/nuevo'), profile('jefe@unimayor.edu.co')));
        await assertFails(setDoc(doc(db, 'users/nuevo'), { ...profile('nuevo@unimayor.edu.co'), admin: true }));
        await assertFails(setDoc(doc(db, 'users/nuevo'), { ...profile('nuevo@unimayor.edu.co'), createdAt: new Date(0) }));
    });

    it('a non-institutional account cannot register', async () => {
        const db = as('ext', 'ext@gmail.com');
        await assertFails(setDoc(doc(db, 'users/ext'), profile('ext@gmail.com')));
    });

    it('a user refreshes its own last login but cannot change the email or the creation time', async () => {
        await register('luis');
        const db = as('luis', 'luis@unimayor.edu.co');
        await assertSucceeds(updateDoc(doc(db, 'users/luis'), { lastLoginAt: serverTimestamp() }));
        await assertFails(updateDoc(doc(db, 'users/luis'), { email: 'otro@unimayor.edu.co' }));
        await assertFails(updateDoc(doc(db, 'users/luis'), { createdAt: serverTimestamp() }));
        await assertFails(updateDoc(doc(db, 'users/luis'), { lastLoginAt: new Date(0) }));
    });

    it('nobody reads other users, lists the registry or deletes a user', async () => {
        await register('luis');
        const db = as('luis', 'luis@unimayor.edu.co');
        await assertFails(getDoc(doc(db, 'users/ana')));
        await assertFails(getDocs(collection(db, 'users')));
        await assertFails(updateDoc(doc(db, 'users/ana'), { lastLoginAt: serverTimestamp() }));
        await assertFails(deleteDoc(doc(db, 'users/luis')));
    });
});
