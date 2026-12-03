import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';

const base = { SESSION_SECRET: 'x'.repeat(32), GOOGLE_CLIENT_ID: 'cid' };

test('refuses to boot without a strong session secret or a Google client id', () => {
    assert.throws(() => loadConfig({ GOOGLE_CLIENT_ID: 'cid' }), /SESSION_SECRET/);
    assert.throws(() => loadConfig({ ...base, SESSION_SECRET: 'short' }), /SESSION_SECRET/);
    assert.throws(() => loadConfig({ SESSION_SECRET: base.SESSION_SECRET }), /GOOGLE_CLIENT_ID/);
});

test('defaults: unimayor.edu.co domain, secure cookies, 8 hour sessions', () => {
    const c = loadConfig(base);
    assert.equal(c.allowedDomain, 'unimayor.edu.co');
    assert.equal(c.cookieSecure, true);
    assert.equal(c.sessionTtlSeconds, 8 * 3600);
    assert.equal(loadConfig({ ...base, INSECURE_COOKIES: '1' }).cookieSecure, false);
});
