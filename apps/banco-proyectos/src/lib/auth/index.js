import { createAuthSession } from './session';
import { createBankLoader } from '../banks';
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
export { isFirebaseConfigured };
