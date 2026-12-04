import test from 'node:test';
import assert from 'node:assert/strict';
import { goHomeOnReload, isReload } from '../src/lib/reload-home.js';

const fakeWindow = (type, path = '/patentes', search = '', hash = '') => {
    const calls = [];
    return {
        calls,
        performance: { getEntriesByType: () => [{ type }] },
        location: { pathname: path, search, hash },
        history: { replaceState: (...args) => calls.push(args) },
    };
};

test('a reload on another page goes back to the home page', () => {
    const win = fakeWindow('reload', '/proyecto/proj_002', '?x=1', '#a');
    assert.equal(goHomeOnReload(win), true);
    assert.deepEqual(win.calls, [[null, '', '/']]);
});

test('opening a link, typing the address or going back keeps the route', () => {
    for (const type of ['navigate', 'back_forward', 'prerender']) {
        const win = fakeWindow(type);
        assert.equal(goHomeOnReload(win), false);
        assert.equal(win.calls.length, 0);
    }
});

test('a reload already on the home page changes nothing', () => {
    const win = fakeWindow('reload', '/');
    assert.equal(goHomeOnReload(win), false);
    assert.equal(win.calls.length, 0);
});

test('falls back to the legacy navigation API', () => {
    assert.equal(isReload({ performance: { navigation: { type: 1 } } }), true);
    assert.equal(isReload({ performance: { navigation: { type: 0 } } }), false);
    assert.equal(isReload({}), false);
});
