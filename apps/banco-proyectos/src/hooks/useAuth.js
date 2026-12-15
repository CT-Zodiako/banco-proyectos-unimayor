import { useEffect, useSyncExternalStore } from 'react';
import { SESSION_HINT_KEY, authSession, isFirebaseConfigured } from '../lib/auth';

const UNCONFIGURED = { status: 'unconfigured', user: null };
const ANON = { status: 'anon', user: null };

const hasHint = () => { try { return localStorage.getItem(SESSION_HINT_KEY) === '1'; } catch { return false; } };

/** Auth state for the private banks: { status: loading | anon | ready | denied | error | unconfigured, user }. Starts Firebase on first use.
    With `passive` (public pages such as Home or the global search) Firebase is only started when this browser had a session before,
    so anonymous visitors never download the Firebase chunk and are simply «anon». */
export default function useAuth({ passive = false } = {}) {
    const configured = isFirebaseConfigured();
    const state = useSyncExternalStore(authSession.subscribe, authSession.getState);
    const hinted = passive && hasHint();
    const active = configured && (!passive || hinted);
    useEffect(() => { if (active) authSession.start(); }, [active]);
    const actions = { signIn: authSession.signIn, signOut: authSession.signOut };
    if (!configured) return { ...UNCONFIGURED, ...actions };
    if (passive && !hinted && state.status === 'loading') return { ...ANON, ...actions };
    return { ...state, ...actions };
}
