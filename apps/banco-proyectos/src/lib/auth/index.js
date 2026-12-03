import { createAuthSession } from './session';
import { createBankLoader } from '../banks';
import { clearPrivateCaches } from '../private-cache';
import { createFirebaseAdapter } from '../firebase/adapter';
import { firebaseConfig, isFirebaseConfigured } from '../firebase/config';

// Singletons for the app. Nothing here touches Firebase until a private page asks for it.
let adapterPromise;
const adapter = () => (adapterPromise ??= createFirebaseAdapter(firebaseConfig));

// The session talks to a thin proxy that waits for the lazily created real adapter.
const proxy = {
    onAuthStateChanged: (cb) => { adapter().then((a) => a.onAuthStateChanged(cb)); },
    signInWithGoogle: async () => (await adapter()).signInWithGoogle(),
    signOut: async () => (await adapter()).signOut(),
    getUserDoc: async (uid) => (await adapter()).getUserDoc(uid),
    createUserDoc: async (uid, data) => (await adapter()).createUserDoc(uid, data),
    touchUserDoc: async (uid) => (await adapter()).touchUserDoc(uid),
};

export const authSession = createAuthSession(proxy);

export const bankLoader = createBankLoader(async (name) => (await adapter()).readCollection(name));
export const readDoc = async (collectionName, id) => (await adapter()).readDoc(collectionName, id);
export const readCollection = async (name) => (await adapter()).readCollection(name);

// A hint for the public pages (Home, global search): «this browser had a session», so they only start Firebase (a lazy chunk) for
// visitors who may be signed in. It is not proof of anything: the real check is the Firebase session and the Firestore rules.
export const SESSION_HINT_KEY = 'banco.session';
const setHint = (on) => { try { if (on) localStorage.setItem(SESSION_HINT_KEY, '1'); else localStorage.removeItem(SESSION_HINT_KEY); } catch { /* storage unavailable */ } };
authSession.subscribe(() => {
    const { status } = authSession.getState();
    if (status === 'ready') { setHint(true); clearPrivateCaches(); }
    if (status === 'anon' || status === 'denied') { setHint(false); clearPrivateCaches(); bankLoader.reset(); }
});
export const hasSessionHint = () => { try { return isFirebaseConfigured() && localStorage.getItem(SESSION_HINT_KEY) === '1'; } catch { return false; } };

/** Starts the session if needed and resolves once it is known (not «loading»), with a safety timeout. */
export function whenAuthSettled(timeoutMs = 8000) {
    authSession.start();
    return new Promise((resolve) => {
        if (authSession.getState().status !== 'loading') { resolve(); return; }
        const timer = setTimeout(() => { off(); resolve(); }, timeoutMs);
        const off = authSession.subscribe(() => {
            if (authSession.getState().status !== 'loading') { clearTimeout(timer); off(); resolve(); }
        });
    });
}

export { isFirebaseConfigured };
