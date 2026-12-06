import { INSTITUTIONAL_DOMAIN } from '../auth/institutional.js';

// The only file that talks to Firebase. The SDK is imported dynamically, so it is a lazy chunk that only the private banks download
// (the public pages never load it). Same shape as the fake of tests/auth-session.test.mjs.
// `config` is the web config of the project; `emulator` ({ authUrl, firestoreHost, firestorePort }) points the SDK at the local
// Firebase emulators (tests/emulator).
export async function createFirebaseAdapter(config, emulator) {
    const [{ initializeApp }, auth, store] = await Promise.all([
        import('firebase/app'), import('firebase/auth'), import('firebase/firestore'),
    ]);
    const app = initializeApp(config);
    const fbAuth = auth.getAuth(app);
    // The session lives in sessionStorage: it ends when the tab or the browser is closed (nothing persists on disk).
    // (Outside a browser, e.g. the emulator tests under Node, there is no sessionStorage and the default stays.)
    if (typeof sessionStorage !== 'undefined') await auth.setPersistence(fbAuth, auth.browserSessionPersistence);
    const db = store.getFirestore(app);
    if (emulator) {
        auth.connectAuthEmulator(fbAuth, emulator.authUrl, { disableWarnings: true });
        store.connectFirestoreEmulator(db, emulator.firestoreHost, emulator.firestorePort);
    }
    const userRef = (uid) => store.doc(db, 'users', uid);

    return {
        onAuthStateChanged: (cb) => auth.onAuthStateChanged(fbAuth, cb),
        signInWithGoogle: () => {
            const provider = new auth.GoogleAuthProvider();
            // `hd` only filters the Google account chooser; the real check is the rules and isInstitutionalEmail.
            provider.setCustomParameters({ hd: INSTITUTIONAL_DOMAIN, prompt: 'select_account' });
            return auth.signInWithPopup(fbAuth, provider);
        },
        signOut: () => auth.signOut(fbAuth),
        getUserDoc: async (uid) => {
            const snap = await store.getDoc(userRef(uid));
            return snap.exists() ? snap.data() : null;
        },
        createUserDoc: (uid, { email, name }) => store.setDoc(userRef(uid), {
            email, name, createdAt: store.serverTimestamp(), lastLoginAt: store.serverTimestamp(),
        }),
        touchUserDoc: (uid) => store.updateDoc(userRef(uid), { lastLoginAt: store.serverTimestamp() }),
        readDoc: async (collectionName, id) => {
            const snap = await store.getDoc(store.doc(db, collectionName, id));
            return snap.exists() ? snap.data() : null;
        },
        readCollection: async (name) => (await store.getDocs(store.collection(db, name))).docs.map((d) => ({ id: d.id, ...d.data() })),
    };
}
