import test from 'node:test';
import assert from 'node:assert/strict';
import { FINDER_KINDS, createFinderProjects } from '../src/lib/finder-projects.js';

const DOCS = {
    finder_manifest: { revistas: ['finder_revistas_01', 'finder_revistas_02'], eventos: ['finder_eventos_01'] },
    finder_revistas_01: { items: [{ id: 'proj_001' }, { id: 'proj_002' }] },
    finder_revistas_02: { items: [{ id: 'proj_003' }] },
    finder_eventos_01: { items: [{ id: 'proj_001', keywords: ['x'] }] },
};
const api = (over = {}) => {
    const reads = [];
    return { reads, hasHint: () => true, whenAuthSettled: async () => {}, getStatus: () => 'ready', readDoc: async (c, id) => { reads.push(`${c}/${id}`); return DOCS[id] ?? null; }, ...over };
};

test('the finder files map to their kind of private projects', () => {
    assert.deepEqual(FINDER_KINDS, { 'publicar-data.json': 'revistas', 'eventos.json': 'eventos' });
});

test('a signed-in user gets the projects of the finder, joined in order, through the manifest', async () => {
    const a = api();
    const load = createFinderProjects(async () => a);
    assert.deepEqual((await load('revistas')).map((p) => p.id), ['proj_001', 'proj_002', 'proj_003']);
    assert.deepEqual(a.reads, ['proyectos/finder_manifest', 'proyectos/finder_revistas_01', 'proyectos/finder_revistas_02']);
    assert.deepEqual((await load('eventos')).map((p) => p.id), ['proj_001']);
});

test('an anonymous visitor (no session hint) gets nothing and Firebase is never asked', async () => {
    const a = api({ hasHint: () => false });
    assert.deepEqual(await createFinderProjects(async () => a)('revistas'), []);
    assert.deepEqual(a.reads, []);
});

test('a session that is not ready, or any failure, gives an empty list instead of breaking the finder', async () => {
    assert.deepEqual(await createFinderProjects(async () => api({ getStatus: () => 'anon' }))('revistas'), []);
    assert.deepEqual(await createFinderProjects(async () => api({ readDoc: async () => { throw new Error('permission-denied'); } }))('revistas'), []);
    assert.deepEqual(await createFinderProjects(async () => { throw new Error('no firebase'); })('revistas'), []);
    assert.deepEqual(await createFinderProjects(async () => api({ readDoc: async () => null }))('revistas'), []);
});
