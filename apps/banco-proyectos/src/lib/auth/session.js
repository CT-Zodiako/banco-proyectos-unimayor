import { isInstitutionalEmail } from './institutional.js';

// Auth state of the visitor for the private banks. `adapter` hides Firebase (src/lib/firebase/adapter.js in the app, a fake in the tests).
// status: loading | anon | ready | denied (signed in with an account that is not institutional) | error (could not register)
const POPUP_CLOSED = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);

export function createAuthSession(adapter) {
    let state = { status: 'loading', user: null };
    const listeners = new Set();
    const set = (next) => { state = next; listeners.forEach((l) => l()); };
    let started = false;

    // First sign-in creates users/{uid}; later ones only refresh the last login. The rules make this document the proof of registration.
    const register = async (fbUser) => {
        const existing = await adapter.getUserDoc(fbUser.uid);
        if (existing) await adapter.touchUserDoc(fbUser.uid);
        else await adapter.createUserDoc(fbUser.uid, { email: fbUser.email, name: fbUser.displayName ?? '' });
    };

    const onUser = async (fbUser) => {
        // Signing out a rejected account fires this with null: keep «denied» so the page can explain it, until the next sign-in attempt.
        if (!fbUser) return state.status === 'denied' ? undefined : set({ status: 'anon', user: null });
        if (!isInstitutionalEmail(fbUser.email) || fbUser.emailVerified !== true) {
            set({ status: 'denied', user: null });
            await adapter.signOut().catch(() => {});
            return undefined;
        }
        try {
            await register(fbUser);
            return set({ status: 'ready', user: { uid: fbUser.uid, email: fbUser.email, name: fbUser.displayName ?? '', photo: fbUser.photoURL ?? null } });
        } catch {
            return set({ status: 'error', user: null });
        }
    };

    return {
        getState: () => state,
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
        start() {
            if (started) return;
            started = true;
            adapter.onAuthStateChanged(onUser);
        },
        async signIn() {
            if (state.status === 'denied') set({ status: 'anon', user: null });
            try {
                await adapter.signInWithGoogle();
            } catch (err) {
                // The page tells the visitor what happened (the popup closed before finishing, or the Firebase error code).
                if (POPUP_CLOSED.has(err?.code)) set({ status: 'anon', user: null, notice: 'popup-closed', code: err.code });
                else set({ status: 'error', user: null, code: err?.code ?? String(err?.message ?? err).slice(0, 80) });
            }
        },
        async signOut() { await adapter.signOut(); },
    };
}
