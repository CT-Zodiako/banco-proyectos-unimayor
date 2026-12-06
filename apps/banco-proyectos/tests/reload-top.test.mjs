import test from 'node:test';
import assert from 'node:assert/strict';
import { topOnReload, isReload } from '../src/lib/reload-top.js';

const fakeWindow = (type, path = '/patentes', search = '', hash = '') => {
    const calls = [];
    return {
        calls,
        performance: { getEntriesByType: () => [{ type }] },
        location: { pathname: path, search, hash },
        history: { scrollRestoration: 'auto', replaceState: (...args) => calls.push(args) },
        scrolled: [],
        scrollTo(...args) { this.scrolled.push(args); },
        listeners: {},
        addEventListener(name, fn) { this.listeners[name] = fn; },
        setTimeout: (fn) => fn(),
    };
};

test('a reload on another page keeps the address and starts at the top', () => {
    const win = fakeWindow('reload', '/proyecto/proj_002', '?x=1', '#a');
    assert.equal(topOnReload(win), true);
    assert.deepEqual(win.calls, []);
    assert.deepEqual(win.scrolled, [[0, 0]]);
});

test('a reload starts at the top: scroll restoration is off while loading and back on afterwards', () => {
    const win = fakeWindow('reload', '/');
    assert.equal(topOnReload(win), true);
    assert.deepEqual(win.scrolled, [[0, 0]]);
    assert.equal(win.history.scrollRestoration, 'manual');
    win.listeners.load();
    assert.equal(win.history.scrollRestoration, 'auto');
});

test('opening a link, typing the address or going back keeps the route', () => {
    for (const type of ['navigate', 'back_forward', 'prerender']) {
        const win = fakeWindow(type);
        assert.equal(topOnReload(win), false);
        assert.equal(win.calls.length, 0);
        assert.equal(win.scrolled.length, 0);
        assert.equal(win.history.scrollRestoration, 'auto');
    }
});

test('a reload on the home page keeps the address', () => {
    const win = fakeWindow('reload', '/');
    assert.equal(topOnReload(win), true);
    assert.equal(win.calls.length, 0);
});

test('falls back to the legacy navigation API', () => {
    assert.equal(isReload({ performance: { navigation: { type: 1 } } }), true);
    assert.equal(isReload({ performance: { navigation: { type: 0 } } }), false);
    assert.equal(isReload({}), false);
});
