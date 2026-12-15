import test from 'node:test';
import assert from 'node:assert/strict';
import { BANKS, flattenBankDocs, createBankLoader } from '../src/lib/banks.js';

test('the two banks have exactly the names the product asks for', () => {
    assert.equal(BANKS.investigacion.label, 'Proyectos de investigación');
    assert.equal(BANKS.patentes.label, 'Proyectos de patentes');
    assert.deepEqual(Object.keys(BANKS), ['investigacion', 'patentes']);
});

test('flattenBankDocs joins the chunked documents and sorts by id', () => {
    const docs = [{ id: 'b', items: [{ id: 'proj_003' }, { id: 'proj_001' }] }, { id: 'a', items: [{ id: 'proj_002' }] }];
    assert.deepEqual(flattenBankDocs(docs).map((i) => i.id), ['proj_001', 'proj_002', 'proj_003']);
    assert.deepEqual(flattenBankDocs([]), []);
    assert.deepEqual(flattenBankDocs([{ id: 'x' }]), []);
});

test('the bank loader reads each Firestore collection once per session and forgets everything on reset', async () => {
    const reads = [];
    const readCollection = async (name) => { reads.push(name); return [{ id: 'd', items: [{ id: `${name}-1` }] }]; };
    const loader = createBankLoader(readCollection);
    assert.deepEqual((await loader.load('investigacion'))[0].id, 'proyectos-1');
    await loader.load('investigacion');
    assert.deepEqual((await loader.load('patentes'))[0].id, 'patentes-1');
    assert.deepEqual(reads, ['proyectos', 'patentes']);
    loader.reset();
    await loader.load('investigacion');
    assert.deepEqual(reads, ['proyectos', 'patentes', 'proyectos']);
    await assert.rejects(() => loader.load('otra'), /unknown bank/);
});

test('a failed read is not cached', async () => {
    let n = 0;
    const loader = createBankLoader(async () => { n += 1; if (n === 1) throw new Error('offline'); return []; });
    await assert.rejects(() => loader.load('patentes'), /offline/);
    assert.deepEqual(await loader.load('patentes'), []);
});

test('flattenInOrder keeps the stored order of the items (documents by id), unlike the id-sorted banks', async () => {
    const { flattenInOrder } = await import('../src/lib/banks.js');
    const docs = [{ id: 'detalle_02', items: [{ id: 'proj_010' }, { id: 'proj_002' }] }, { id: 'detalle_01', items: [{ id: 'proj_300' }] }];
    assert.deepEqual(flattenInOrder(docs).map((i) => i.id), ['proj_300', 'proj_010', 'proj_002']);
});
