import test from 'node:test';
import assert from 'node:assert/strict';
import { isInstitutionalIdentity } from '../src/identity.js';

const ok = { email: 'ana@unimayor.edu.co', email_verified: true, hd: 'unimayor.edu.co' };

test('accepts a verified @unimayor.edu.co account of the unimayor Google domain (case-insensitive)', () => {
    assert.equal(isInstitutionalIdentity(ok, 'unimayor.edu.co'), true);
    assert.equal(isInstitutionalIdentity({ ...ok, email: 'Ana.Perez@UniMayor.edu.co' }, 'unimayor.edu.co'), true);
});

test('rejects other domains, lookalikes, subdomains and malformed addresses', () => {
    const bad = [
        { ...ok, email: 'ana@gmail.com', hd: undefined },
        { ...ok, email: 'ana@unimayor.edu.co.evil.com' },
        { ...ok, email: 'ana@evilunimayor.edu.co' },
        { ...ok, email: 'ana@mail.unimayor.edu.co' },
        { ...ok, email: 'a@b@unimayor.edu.co' },
        { ...ok, email: '@unimayor.edu.co' },
        { ...ok, email: ' ana@unimayor.edu.co' },
    ];
    for (const p of bad) assert.equal(isInstitutionalIdentity(p, 'unimayor.edu.co'), false, p.email);
});

test('rejects an unverified email, a missing or different hd claim, and empty payloads', () => {
    assert.equal(isInstitutionalIdentity({ ...ok, email_verified: false }, 'unimayor.edu.co'), false);
    assert.equal(isInstitutionalIdentity({ ...ok, email_verified: 'true' }, 'unimayor.edu.co'), false);
    assert.equal(isInstitutionalIdentity({ ...ok, hd: undefined }, 'unimayor.edu.co'), false);
    assert.equal(isInstitutionalIdentity({ ...ok, hd: 'gmail.com' }, 'unimayor.edu.co'), false);
    for (const p of [null, undefined, {}, 'x']) assert.equal(isInstitutionalIdentity(p, 'unimayor.edu.co'), false);
});
