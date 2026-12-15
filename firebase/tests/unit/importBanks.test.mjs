import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkBySize, buildBankDocs, importBanks } from '../../scripts/importBanks.js';
import { createFakeFirestore } from './fakeFirestore.mjs';

const item = (id, pad = 0) => ({ id, titulo: `T ${id}`, texto: 'x'.repeat(pad) });

test('chunkBySize groups items in order without exceeding the byte limit, and never drops or splits an item', () => {
    const items = [item('a', 100), item('b', 100), item('c', 100), item('d', 100)];
    const one = Buffer.byteLength(JSON.stringify(items[0]));
    const chunks = chunkBySize(items, one * 2 + 5);
    assert.deepEqual(chunks.map((c) => c.map((i) => i.id)), [['a', 'b'], ['c', 'd']]);
    assert.deepEqual(chunkBySize([], 1000), []);
    assert.throws(() => chunkBySize([item('big', 5000)], 1000), /larger than/);
});

test('buildBankDocs makes the layout the app reads: proyectos/indice + proyectos/detalle_NN and patentes/lote_NN', () => {
    const docs = buildBankDocs({
        indice: [{ id: 'proj_001', titulo: 'A' }],
        projects: [item('proj_001', 10), item('proj_002', 10)],
        patentes: [item('SBC-1', 10)],
        finder: { revistas: [item('proj_001', 10)], eventos: [item('proj_001', 5)] },
        maxBytes: 100_000,
    });
    assert.deepEqual(docs.map((d) => `${d.collection}/${d.id}`), [
        'proyectos/indice', 'proyectos/finder_manifest', 'proyectos/finder_revistas_01', 'proyectos/finder_eventos_01',
        'proyectos/detalle_01', 'patentes/lote_01',
    ]);
    assert.deepEqual(docs[1].data, { revistas: ['finder_revistas_01'], eventos: ['finder_eventos_01'] });
    assert.deepEqual(docs[0].data.items.map((i) => i.id), ['proj_001']);
    assert.deepEqual(docs[4].data.items.map((i) => i.id), ['proj_001', 'proj_002']);
});

test('buildBankDocs refuses an empty bank so a broken export can never wipe the data', () => {
    const ok = { indice: [item('p')], projects: [item('p')], patentes: [item('s')], finder: { revistas: [item('p')], eventos: [item('p')] }, maxBytes: 1000 };
    assert.throws(() => buildBankDocs({ ...ok, indice: [] }), /indice is empty/);
    assert.throws(() => buildBankDocs({ ...ok, patentes: [] }), /patentes is empty/);
    assert.throws(() => buildBankDocs({ ...ok, finder: { revistas: [item('p')], eventos: [] } }), /finder.eventos is empty/);
    assert.throws(() => buildBankDocs({ ...ok, finder: undefined }), /finder.revistas is empty/);
});

test('importBanks writes every document, replaces the previous chunks and is idempotent', async () => {
    const db = createFakeFirestore();
    const args = { indice: [{ id: 'p1' }], projects: [item('p1', 50), item('p2', 50), item('p3', 50)], patentes: [item('s1')], finder: { revistas: [item('p1')], eventos: [item('p1')] } };
    const first = await importBanks(db, { ...args, maxBytes: 200 });
    assert.ok(first.written >= 3);
    const detalleDocs = (await db.collection('proyectos').get()).docs.map((d) => d.id).filter((id) => id.startsWith('detalle_'));
    assert.ok(detalleDocs.length >= 2);
    // re-run with a bigger chunk size: old, now-unused detalle chunks must disappear
    await importBanks(db, { ...args, maxBytes: 100_000 });
    const after = (await db.collection('proyectos').get()).docs.map((d) => d.id).sort();
    assert.deepEqual(after, ['detalle_01', 'finder_eventos_01', 'finder_manifest', 'finder_revistas_01', 'indice']);
    const items = (await db.collection('proyectos').get()).docs.filter((d) => d.id === 'detalle_01').flatMap((d) => d.data().items);
    assert.deepEqual(items.map((i) => i.id), ['p1', 'p2', 'p3']);
});
