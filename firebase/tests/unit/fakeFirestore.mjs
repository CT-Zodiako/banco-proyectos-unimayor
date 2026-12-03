// Minimal in-memory stand-in for the subset of @google-cloud/firestore that src/firestoreStore.js uses
// (collection().doc().get/create/update, collection().get, batch().set().commit). Same error code as the real one for create().
export function createFakeFirestore() {
    const collections = new Map();
    const col = (name) => { if (!collections.has(name)) collections.set(name, new Map()); return collections.get(name); };
    const snap = (id, data) => ({ id, exists: data !== undefined, data: () => (data === undefined ? undefined : structuredClone(data)) });
    const doc = (name, id) => ({
        id,
        collection: name,
        async get() { return snap(id, col(name).get(id)); },
        async create(data) {
            if (col(name).has(id)) throw Object.assign(new Error('6 ALREADY_EXISTS: Document already exists'), { code: 6 });
            col(name).set(id, structuredClone(data));
        },
        async set(data) { col(name).set(id, structuredClone(data)); },
        async delete() { col(name).delete(id); },
        async update(patch) {
            if (!col(name).has(id)) throw Object.assign(new Error('5 NOT_FOUND'), { code: 5 });
            col(name).set(id, { ...col(name).get(id), ...structuredClone(patch) });
        },
    });
    return {
        collection: (name) => ({
            doc: (id) => doc(name, id),
            async get() { return { docs: [...col(name)].map(([id, data]) => snap(id, data)) }; },
        }),
        batch() {
            const ops = [];
            return {
                set(ref, data) { ops.push([ref, data]); return this; },
                async commit() { for (const [ref, data] of ops) col(ref.collection)?.set(ref.id, structuredClone(data)); },
            };
        },
        _collections: collections,
    };
}
