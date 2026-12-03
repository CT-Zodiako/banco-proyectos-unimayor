import test from 'node:test';
import assert from 'node:assert/strict';
import { createFirestoreStore } from '../src/firestoreStore.js';
import { createFakeFirestore } from './helpers/fakeFirestore.mjs';
import { parseIdeasJson, importIdeas } from '../src/importIdeas.js';

const row = (id) => ({ id, source: 'idea', area: 'A', familia: 'F', titulo: `T ${id}`, proteccion: 'Patente de invención', data: { k: id } });

test('parseIdeasJson accepts an array and rejects anything else with a clear message', () => {
    assert.equal(parseIdeasJson(JSON.stringify([row('A-1')])).length, 1);
    assert.throws(() => parseIdeasJson('{"ideas":[]}'), /array/);
    assert.throws(() => parseIdeasJson('not json'), /valid JSON/);
    assert.throws(() => parseIdeasJson('[]'), /empty/);
});

test('importIdeas loads every row and re-running it changes nothing (idempotent)', async () => {
    const store = createFirestoreStore(createFakeFirestore());
    const rows = [row('A-1'), row('A-2')];
    assert.equal(await importIdeas(store, rows), 2);
    assert.equal(await importIdeas(store, rows), 2);
    assert.equal((await store.listIdeas()).length, 2);
});
