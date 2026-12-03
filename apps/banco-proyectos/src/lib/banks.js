// The two private banks. Each one is a Firestore collection of chunked documents `{ items: [...] }` (a document per project
// would burn the free read quota; see odd/tasks/firebase-total.md S6).
export const BANKS = {
    investigacion: { collection: 'proyectos', label: 'Proyectos de investigación', path: '/proyectos' },
    patentes: { collection: 'patentes', label: 'Proyectos de patentes', path: '/patentes' },
};

export const flattenBankDocs = (docs) => docs
    .flatMap((d) => (Array.isArray(d.items) ? d.items : []))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));

/** Joins chunked documents keeping the order they were written in (documents by id, items as stored): the projects keep their catalog order. */
export const flattenInOrder = (docs) => [...docs].sort((a, b) => String(a.id).localeCompare(String(b.id)))
    .flatMap((d) => (Array.isArray(d.items) ? d.items : []));

/** One read per bank per session; a failed read is not cached. `readCollection(name)` returns [{ id, items }]. */
export function createBankLoader(readCollection) {
    let cache = new Map();
    return {
        load(key) {
            const bank = BANKS[key];
            if (!bank) return Promise.reject(new Error(`unknown bank: ${key}`));
            if (!cache.has(key)) {
                cache.set(key, readCollection(bank.collection).then(flattenBankDocs, (err) => { cache.delete(key); throw err; }));
            }
            return cache.get(key);
        },
        reset() { cache = new Map(); },
    };
}
