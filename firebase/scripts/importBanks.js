// Builds and writes the two private banks to Firestore (run locally with the Admin credentials, see import-banks.mjs).
//   proyectos/indice        { items: light index of the projects }                    (what the catalog, search and Home read)
//   proyectos/detalle_NN    { items: full projects }                                  (chunks, a project page reads them)
//   patentes/lote_NN        { items: patent bank rows: ideas and research lines }
// Documents are chunks because the Spark plan allows 50k reads per day and a Firestore document holds up to 1 MiB.

export function chunkBySize(items, maxBytes) {
    const chunks = [];
    let current = [];
    let size = 0;
    for (const item of items) {
        const bytes = Buffer.byteLength(JSON.stringify(item));
        if (bytes > maxBytes) throw new Error(`item ${item?.id} is larger than the chunk limit (${bytes} > ${maxBytes} bytes)`);
        if (current.length && size + bytes > maxBytes) { chunks.push(current); current = []; size = 0; }
        current.push(item);
        size += bytes;
    }
    if (current.length) chunks.push(current);
    return chunks;
}

const pad = (n) => String(n).padStart(2, '0');
export const DEFAULT_MAX_BYTES = 700_000; // below the 1 MiB document limit, with room for field names

export function buildBankDocs({ indice, projects, patentes, maxBytes = DEFAULT_MAX_BYTES }) {
    for (const [name, rows] of [['indice', indice], ['projects', projects], ['patentes', patentes]]) {
        if (!Array.isArray(rows) || !rows.length) throw new Error(`${name} is empty: refusing to write an empty bank`);
    }
    return [
        { collection: 'proyectos', id: 'indice', data: { items: indice } },
        ...chunkBySize(projects, maxBytes).map((items, i) => ({ collection: 'proyectos', id: `detalle_${pad(i + 1)}`, data: { items } })),
        ...chunkBySize(patentes, maxBytes).map((items, i) => ({ collection: 'patentes', id: `lote_${pad(i + 1)}`, data: { items } })),
    ];
}

/** Writes the banks and removes chunks left over from a previous run. Returns { written, removed }. */
export async function importBanks(db, input) {
    const docs = buildBankDocs(input);
    const wanted = new Set(docs.map((d) => `${d.collection}/${d.id}`));
    for (const d of docs) {
        // one write per document: they are large, so batches would not help and a failure stays easy to see
        await db.collection(d.collection).doc(d.id).set(d.data);
    }
    let removed = 0;
    for (const collection of ['proyectos', 'patentes']) {
        const { docs: existing } = await db.collection(collection).get();
        for (const doc of existing) {
            if (!wanted.has(`${collection}/${doc.id}`)) { await db.collection(collection).doc(doc.id).delete(); removed += 1; }
        }
    }
    return { written: docs.length, removed };
}
