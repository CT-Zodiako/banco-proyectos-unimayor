import test from 'node:test';
import assert from 'node:assert/strict';
import { createFirestoreStore } from '../src/firestoreStore.js';
import { createFakeFirestore } from './helpers/fakeFirestore.mjs';

const fresh = () => { const db = createFakeFirestore(); return { db, store: createFirestoreStore(db) }; };

test('upsertUser registers once, then only refreshes the last login', async () => {
    const { store } = fresh();
    const first = await store.upsertUser({ email: 'Ana@UniMayor.edu.co', name: 'Ana', picture: 'p' }, 1000);
    assert.equal(first.created, true);
    assert.deepEqual(first.user, { email: 'ana@unimayor.edu.co', name: 'Ana', picture: 'p', createdAt: 1000, lastLoginAt: 1000 });
    const again = await store.upsertUser({ email: 'ana@unimayor.edu.co', name: undefined, picture: undefined }, 5000);
    assert.equal(again.created, false);
    assert.equal(again.user.createdAt, 1000);
    assert.equal(again.user.lastLoginAt, 5000);
    assert.equal(again.user.name, 'Ana');
});

test('two first logins at the same time register the user exactly once', async () => {
    const { store } = fresh();
    const results = await Promise.all([
        store.upsertUser({ email: 'ana@unimayor.edu.co', name: 'Ana' }, 1),
        store.upsertUser({ email: 'ana@unimayor.edu.co', name: 'Ana' }, 2),
    ]);
    assert.deepEqual(results.map((r) => r.created).sort(), [false, true]);
});

test('findUser is case-insensitive and returns null for strangers', async () => {
    const { store } = fresh();
    await store.upsertUser({ email: 'ana@unimayor.edu.co', name: 'Ana' }, 1);
    assert.equal((await store.findUser('ANA@unimayor.edu.co')).email, 'ana@unimayor.edu.co');
    assert.equal(await store.findUser('nobody@unimayor.edu.co'), null);
});

test('upsertIdeas inserts and updates by id; listIdeas returns them with their full data, ordered', async () => {
    const { store } = fresh();
    const a = { id: 'SBC-2', source: 'idea', area: 'SBC-IoT', familia: 'IoT', titulo: 'B', proteccion: 'Modelo de utilidad', data: { Puntaje: 80, 'Qué se podría proteger': 'x' } };
    const b = { id: 'SBC-1', source: 'idea', area: 'SBC-IoT', familia: 'IoT', titulo: 'A', proteccion: 'Patente de invención', data: { Puntaje: 90 } };
    assert.equal(await store.upsertIdeas([a, b]), 2);
    await store.upsertIdeas([{ ...a, titulo: 'B2' }]);
    const list = await store.listIdeas();
    assert.deepEqual(list.map((i) => [i.id, i.titulo]), [['SBC-1', 'A'], ['SBC-2', 'B2']]);
    assert.deepEqual(list[1].data, a.data);
});

test('upsertIdeas writes in batches (Firestore allows 500 writes per batch) and keeps every row', async () => {
    const { store } = fresh();
    const many = Array.from({ length: 1100 }, (_, i) => ({ id: `X-${String(i).padStart(4, '0')}`, source: 'idea', titulo: `T${i}`, data: { n: i } }));
    assert.equal(await store.upsertIdeas(many), 1100);
    assert.equal((await store.listIdeas()).length, 1100);
});

test('upsertIdeas rejects malformed rows without writing anything', async () => {
    const { store } = fresh();
    await assert.rejects(() => store.upsertIdeas([{ id: 'X-1', source: 'idea', titulo: 'ok', data: {} }, { id: '', titulo: 'bad' }]), /invalid idea/);
    assert.equal((await store.listIdeas()).length, 0);
});

test('migrate has nothing to do on Firestore (collections appear on first write)', async () => {
    await createFirestoreStore(createFakeFirestore()).migrate();
});
