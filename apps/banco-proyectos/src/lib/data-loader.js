import { FINDER_KINDS, loadFinderProjects } from './finder-projects.js';
import { registerPrivateCache } from './private-cache.js';

// The finder data (publicar-data.json ~2.4 MB, publicar-catalog.json ~2.6 MB, eventos.json ~0.3 MB) is not bundled in
// the JS: it lives in public/data/ and is fetched at runtime from <base>/data/<file>, where nginx compresses it.
export const DATA_FILES = {
    publicar: 'publicar-data.json',
    catalog: 'publicar-catalog.json',
    eventos: 'eventos.json',
};

export function dataUrl(baseUrl, file) {
    const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    return `${base}data/${file}`;
}

// One download per file shared by everyone who asks for it (a page and the project panel). A failed download is not
// kept, so asking again retries it.
//
// `enrich(file, data)` may complete what was downloaded (the finders get their private projects this way). Whatever it returns is
// what callers receive; `reset()` forgets everything (signing in or out changes what a visitor may see).
export function createDataLoader(fetchImpl, baseUrl, enrich) {
    let cache = new Map();

    function load(file) {
        if (cache.has(file)) return cache.get(file);
        const promise = fetchImpl(dataUrl(baseUrl, file))
            .then((response) => {
                if (!response.ok) throw new Error(`HTTP ${response.status} loading ${file}`);
                return response.json();
            })
            .then((data) => (enrich ? enrich(file, data) : data))
            .catch((error) => {
                if (cache.get(file) === promise) cache.delete(file);
                throw error;
            });
        cache.set(file, promise);
        return promise;
    }

    return { load, reset: () => { cache = new Map(); } };
}

// The public JSON of the finders may still carry `projects` (older builds): when it does, those win. Otherwise the projects come
// from Firestore for a signed-in user and are empty for everyone else (src/lib/finder-projects.js).
async function withPrivateProjects(file, data) {
    const kind = FINDER_KINDS[file];
    if (!kind || (Array.isArray(data?.projects) && data.projects.length)) return data;
    return { ...data, projects: await loadFinderProjects(kind) };
}

const loader = createDataLoader((url) => fetch(url), import.meta.env?.BASE_URL ?? '/', withPrivateProjects);
registerPrivateCache(loader.reset);

export const loadData = loader.load;
