import test from 'node:test';
import assert from 'node:assert/strict';
import { createProjectsLoader, loadProjects, loadedProjects, setProjectsSource } from '../src/lib/projects-loader.js';
import { localProjectsSource } from './helpers/local-projects-source.mjs';
import { projects } from '../src/data/projects/index.js';

const source = [{ id: 'a' }, { id: 'b' }];

test('nothing is loaded until load() is called, and peek() says so', () => {
    let calls = 0;
    const loader = createProjectsLoader(async () => { calls += 1; return { projects: source }; });
    assert.equal(loader.peek(), null);
    assert.equal(calls, 0);
});

test('load() resolves with the projects of the module, then peek() returns them synchronously', async () => {
    const loader = createProjectsLoader(async () => ({ projects: source }));
    assert.equal(await loader.load(), source);
    assert.equal(loader.peek(), source);
});

test('several callers share one download', async () => {
    let calls = 0;
    const loader = createProjectsLoader(async () => { calls += 1; return { projects: source }; });
    const [first, second] = await Promise.all([loader.load(), loader.load()]);
    await loader.load();
    assert.equal(first, second);
    assert.equal(calls, 1);
});

test('a failed download is not kept: the next load() tries again and can succeed', async () => {
    let calls = 0;
    const loader = createProjectsLoader(async () => {
        calls += 1;
        if (calls === 1) throw new Error('chunk failed');
        return { projects: source };
    });
    await assert.rejects(loader.load(), /chunk failed/);
    assert.equal(loader.peek(), null);
    assert.equal(await loader.load(), source);
    assert.equal(calls, 2);
});

test('the default loader serves the projects of the source it was given', async () => {
    setProjectsSource(localProjectsSource);
    assert.equal(loadedProjects(), null);
    const loaded = await loadProjects();
    assert.equal(loaded, projects);
    assert.equal(loaded.length, 286);
    assert.equal(loadedProjects(), projects);
});

test('reset() forgets what was loaded and a download that was in flight does not come back', async () => {
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    const loader = createProjectsLoader(async () => { await gate; return { projects: source }; });
    const pending = loader.load();
    loader.reset();
    release();
    assert.equal(await pending, source);
    assert.equal(loader.peek(), null);
    assert.equal(await loader.load(), source);
    assert.equal(loader.peek(), source);
    loader.reset();
    assert.equal(loader.peek(), null);
});

test('clearPrivateCaches resets the registered loaders (signing out) and unregister stops it', async () => {
    const { registerPrivateCache, clearPrivateCaches } = await import('../src/lib/private-cache.js');
    let a = 0; let b = 0;
    const offA = registerPrivateCache(() => { a += 1; });
    registerPrivateCache(() => { b += 1; });
    clearPrivateCaches();
    offA();
    clearPrivateCaches();
    assert.deepEqual([a, b], [1, 2]);
});
