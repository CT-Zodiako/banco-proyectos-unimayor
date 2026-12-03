import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// The private banks need an institutional Firebase session. By default every test is signed in; a test that cares about the
// session sets `globalThis.__authState` (see tests/dom/banks.test.jsx). Firebase itself is never loaded in the tests.
const SIGNED_IN = { status: 'ready', user: { uid: 'u1', email: 'ana@unimayor.edu.co', name: 'Ana Pérez', photo: null } };
vi.mock('../../src/hooks/useAuth.js', () => ({
    default: () => ({ ...(globalThis.__authState ?? SIGNED_IN), signIn: globalThis.__signIn ?? (() => {}), signOut: globalThis.__signOut ?? (() => {}) }),
}));
// Until the real project data leaves the repository (odd/tasks/firebase-total.md T6b) the fake Firestore serves it from src/data.
vi.mock('../../src/lib/auth/index.js', () => ({
    isFirebaseConfigured: () => true,
    SESSION_HINT_KEY: 'banco.session',
    hasSessionHint: () => Boolean(globalThis.__hint),
    whenAuthSettled: async () => {},
    authSession: { subscribe: () => () => {}, getState: () => ({ status: 'ready', user: null }), start: () => {}, signIn: () => {}, signOut: () => {} },
    bankLoader: { load: (key) => (globalThis.__loadBank ? globalThis.__loadBank(key) : Promise.resolve([])), reset: () => {} },
    // The data modules are imported at request time (not when this mock is built) so a test can replace them with vi.doMock
    // to hold or fail «the download», exactly as it did when the app imported them itself.
    readDoc: async (collection, id) => {
        if (globalThis.__readDoc) return globalThis.__readDoc(collection, id);
        if (collection === 'proyectos' && id === 'indice') return { items: (await import('../../src/data/projects-index.js')).projectsIndex };
        return null;
    },
    readCollection: async (name) => {
        if (globalThis.__readCollection) return globalThis.__readCollection(name);
        return name === 'proyectos' ? [{ id: 'detalle_01', items: (await import('../../src/data/projects/index.js')).projects }] : [];
    },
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
    delete globalThis.__authState; delete globalThis.__signIn; delete globalThis.__signOut; delete globalThis.__loadBank; delete globalThis.__readDoc; delete globalThis.__hint; delete globalThis.__readCollection;
    window.localStorage.clear();
    window.sessionStorage.clear();
    document.body.removeAttribute('class');
    document.body.removeAttribute('style');
});
