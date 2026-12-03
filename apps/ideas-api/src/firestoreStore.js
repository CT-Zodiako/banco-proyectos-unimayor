// Firestore store. `db` is a `Firestore` instance of @google-cloud/firestore (or the fake used by the tests).
// Collections: `users` (document id = lowercase email) and `ideas` (document id = idea id). Only this server reads them,
// through the Admin credentials: the Firestore rules must deny every client access (see the README).
const BATCH_LIMIT = 400; // Firestore allows 500 writes per batch
const ALREADY_EXISTS = 6;

const toUser = (d) => ({ email: d.email, name: d.name ?? null, picture: d.picture ?? null, createdAt: d.createdAt, lastLoginAt: d.lastLoginAt });
const validIdea = (i) => i && typeof i.id === 'string' && i.id.trim() && !i.id.includes('/') && typeof i.titulo === 'string' && i.titulo.trim()
    && typeof i.source === 'string' && i.data && typeof i.data === 'object';

export function createFirestoreStore(db) {
    const users = db.collection('users');
    const ideas = db.collection('ideas');

    const touch = async (ref, name, now) => {
        await ref.update({ lastLoginAt: now, ...(name ? { name } : {}) });
        return toUser((await ref.get()).data());
    };

    return {
        migrate: async () => {},

        async upsertUser({ email, name, picture }, now) {
            const key = email.toLowerCase();
            const ref = users.doc(key);
            try {
                // create() fails when the document exists, so two first logins at once register the user only once.
                await ref.create({ email: key, name: name ?? null, picture: picture ?? null, createdAt: now, lastLoginAt: now });
                return { user: toUser((await ref.get()).data()), created: true };
            } catch (err) {
                if (err.code !== ALREADY_EXISTS) throw err;
                return { user: await touch(ref, name, now), created: false };
            }
        },

        async findUser(email) {
            const snap = await users.doc(String(email).toLowerCase()).get();
            return snap.exists ? toUser(snap.data()) : null;
        },

        async listIdeas() {
            const { docs } = await ideas.get();
            return docs.map((d) => d.data()).sort((a, b) => a.source.localeCompare(b.source) || a.id.localeCompare(b.id));
        },

        /** Inserts or replaces ideas by id. All rows are validated first, so a bad row writes nothing. */
        async upsertIdeas(rows) {
            const bad = rows.find((i) => !validIdea(i));
            if (bad !== undefined) throw new Error(`invalid idea: ${JSON.stringify(bad?.id ?? bad)}`);
            for (let start = 0; start < rows.length; start += BATCH_LIMIT) {
                const batch = db.batch();
                for (const i of rows.slice(start, start + BATCH_LIMIT)) {
                    batch.set(ideas.doc(i.id), {
                        id: i.id, source: i.source, area: i.area ?? null, familia: i.familia ?? null,
                        titulo: i.titulo, proteccion: i.proteccion ?? null, data: i.data,
                    });
                }
                await batch.commit();
            }
            return rows.length;
        },
    };
}
