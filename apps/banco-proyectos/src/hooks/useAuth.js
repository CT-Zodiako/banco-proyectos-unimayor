import { useEffect, useSyncExternalStore } from 'react';
import { authSession, isFirebaseConfigured } from '../lib/auth';

const UNCONFIGURED = { status: 'unconfigured', user: null };

/** Auth state for the private banks: { status: loading | anon | ready | denied | error | unconfigured, user }. Starts Firebase on first use. */
export default function useAuth() {
    const configured = isFirebaseConfigured();
    const state = useSyncExternalStore(authSession.subscribe, authSession.getState);
    useEffect(() => { if (configured) authSession.start(); }, [configured]);
    return {
        ...(configured ? state : UNCONFIGURED),
        signIn: authSession.signIn,
        signOut: authSession.signOut,
    };
}
