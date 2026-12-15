// The projects come in two on-demand loads, so the entry bundle carries neither (and the repository carries none: they are
// private, read from Firestore after sign-in, see src/lib/projects-firestore.js):
//  - the light index: what the catalog, the global search and the Home figures read;
//  - the full data: only the project page and the comparison need it.
// One download is shared by everyone who asks; a failed one is not kept, so asking again retries it. Signing out clears both
// (src/lib/private-cache.js). Tests and scripts inject their own data with setProjectsSource().
import { registerPrivateCache } from './private-cache.js';
import { firestoreProjectsSource } from './projects-firestore.js';

export function createProjectsLoader(importer, select = (module) => module.projects) {
    let loaded = null;
    let pending = null;
    let generation = 0; // a download that finishes after reset() must not repopulate the cache

    function load() {
        if (loaded) return Promise.resolve(loaded);
        if (!pending) {
            const mine = generation;
            const attempt = importer()
                .then((module) => {
                    const value = select(module);
                    if (mine === generation) loaded = value;
                    return value;
                })
                .finally(() => { if (pending === attempt) pending = null; });
            pending = attempt;
        }
        return pending;
    }

    function reset() { generation += 1; loaded = null; pending = null; }

    return { load, peek: () => loaded, reset };
}

let source = firestoreProjectsSource;
const full = createProjectsLoader(() => source.full().then((projects) => ({ projects })));
const index = createProjectsLoader(() => source.index().then((projectsIndex) => ({ projectsIndex })), (module) => module.projectsIndex);
registerPrivateCache(() => { full.reset(); index.reset(); });

/** Replaces where the projects come from ({ index(), full() }, both returning promises) and forgets what was loaded. */
export function setProjectsSource(next) {
    source = next;
    full.reset();
    index.reset();
}

export const loadProjects = full.load;
/** The full projects once they are loaded, otherwise null (for a first render that needs no waiting). */
export const loadedProjects = full.peek;

export const loadProjectsIndex = index.load;
/** The light index once it is loaded, otherwise null. */
export const loadedProjectsIndex = index.peek;
