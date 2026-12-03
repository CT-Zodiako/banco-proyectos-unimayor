// The finders (Eventos académicos, Dónde publicar) used to ship the 286 projects inside their public JSON files. The projects are
// private now: signed-in users get what the finders need about them from Firestore, everyone else gets none and the finders work
// without the project selector.
//   proyectos/finder_manifest      { revistas: [doc ids], eventos: [doc ids] }
//   proyectos/finder_revistas_NN   { items: projects with their journal matches }   (Dónde publicar)
//   proyectos/finder_eventos_NN    { items: projects with topics and keywords }     (Eventos académicos)
export const FINDER_KINDS = { 'publicar-data.json': 'revistas', 'eventos.json': 'eventos' };

/** `getApi()` resolves { hasHint(), whenAuthSettled(), getStatus(), readDoc(collection, id) } (the real one is src/lib/auth). */
export function createFinderProjects(getApi) {
    return async function loadFinderProjects(kind) {
        try {
            const api = await getApi();
            if (!api.hasHint()) return []; // an anonymous visitor: do not even start Firebase
            await api.whenAuthSettled();
            if (api.getStatus() !== 'ready') return [];
            const manifest = await api.readDoc('proyectos', 'finder_manifest');
            const docs = await Promise.all((manifest?.[kind] ?? []).map((id) => api.readDoc('proyectos', id)));
            return docs.flatMap((doc) => (Array.isArray(doc?.items) ? doc.items : []));
        } catch {
            return []; // the finders still work without the project selector
        }
    };
}

export const loadFinderProjects = createFinderProjects(async () => {
    const auth = await import('./auth/index.js');
    return {
        hasHint: auth.hasSessionHint, whenAuthSettled: auth.whenAuthSettled,
        getStatus: () => auth.authSession.getState().status, readDoc: auth.readDoc,
    };
});
