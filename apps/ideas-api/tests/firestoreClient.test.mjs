import test from 'node:test';
import assert from 'node:assert/strict';
import { parseServiceAccount } from '../src/firestoreClient.js';

test('parseServiceAccount accepts a service account key and rejects anything else with a clear message', () => {
    const key = { project_id: 'p', client_email: 'a@p.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----' };
    assert.equal(parseServiceAccount(JSON.stringify(key)).project_id, 'p');
    assert.throws(() => parseServiceAccount('not json'), /JSON content/);
    assert.throws(() => parseServiceAccount('{"project_id":"p"}'), /missing/);
});
