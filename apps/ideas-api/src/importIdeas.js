/** Parses the JSON export of the idea bank (an array of {id, source, area, familia, titulo, proteccion, data}). */
export function parseIdeasJson(text) {
    let value;
    try {
        value = JSON.parse(text);
    } catch {
        throw new Error('The file is not valid JSON');
    }
    if (!Array.isArray(value)) throw new Error('The file must contain a JSON array of ideas');
    if (!value.length) throw new Error('The file is empty: refusing to import nothing');
    return value;
}

export async function importIdeas(store, ideas) {
    await store.migrate();
    return store.upsertIdeas(ideas);
}
