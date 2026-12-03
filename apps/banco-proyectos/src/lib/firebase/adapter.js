import { INSTITUTIONAL_DOMAIN } from '../auth/institutional';
import { firebaseConfig } from './config';

// The only file that talks to Firebase. The SDK is imported dynamically, so it is a lazy chunk that only the private banks download
// (the public pages never load it). Same shape as the fake of tests/auth-session.test.mjs.
export async function createFirebaseAdapter() {
    const [{ initializeApp }, auth, store] = await Promise.all([
        import('firebase/app'), import('firebase/auth'), import('firebase/firestore'),
    ]);
    const app = initializeApp(firebaseConfig);
    const fbAuth = auth.getAuth(app);
    const db = store.getFirestore(app);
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
        readCollection: async (name) => (await store.getDocs(store.collection(db, name))).docs.map((d) => ({ id: d.id, ...d.data() })),
    };
}
