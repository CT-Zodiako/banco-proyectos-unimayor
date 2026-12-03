import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// The private banks need an institutional Firebase session. By default every test is signed in; a test that cares about the
// session sets `globalThis.__authState` (see tests/dom/banks.test.jsx). Firebase itself is never loaded in the tests.
const SIGNED_IN = { status: 'ready', user: { uid: 'u1', email: 'ana@unimayor.edu.co', name: 'Ana Pérez', photo: null } };
vi.mock('../../src/hooks/useAuth.js', () => ({
    default: () => ({ ...(globalThis.__authState ?? SIGNED_IN), signIn: globalThis.__signIn ?? (() => {}), signOut: globalThis.__signOut ?? (() => {}) }),
}));
vi.mock('../../src/lib/auth/index.js', () => ({
    isFirebaseConfigured: () => true,
    authSession: {},
    bankLoader: { load: (key) => (globalThis.__loadBank ? globalThis.__loadBank(key) : Promise.resolve([])) },
}));

// Each test loads the app modules again (fresh data cache), so the first screen can take a moment on a slow machine.
configure({ asyncUtilTimeout: 5000 });

// vitest runs without globals, so Testing Library cannot register its own cleanup.
beforeEach(() => {
    // React Router 6 announces its v7 flags on every router mount; that is noise in the test output.
    const warn = console.warn;
    vi.spyOn(console, 'warn').mockImplementation((...args) => {
        if (!String(args[0]).includes('React Router Future Flag Warning')) warn(...args);
    });
    // jsdom does not implement scrolling (ScrollToTop calls it on every route change).
    window.scrollTo = vi.fn();
});

afterEach(() => {
    cleanup();
    delete globalThis.__authState; delete globalThis.__signIn; delete globalThis.__signOut; delete globalThis.__loadBank;
    window.localStorage.clear();
    window.sessionStorage.clear();
    document.body.removeAttribute('class');
    document.body.removeAttribute('style');
});
