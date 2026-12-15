// The committed journal data (written by pipelines/donde-publicar/pipeline/build.py) is what the React page reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../public/data/${name}`, import.meta.url), 'utf8'));
const data = read('publicar-data.json');
const catalog = read('publicar-catalog.json');

test('the journal data is plain JSON with the payload keys the page reads', () => {
    assert.deepEqual(Object.keys(data), ['generated', 'sources', 'themes', 'projects', 'journals']);
    assert.match(data.generated, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(Object.keys(data.sources), ['doaj_free_journals', 'scimago_ranked_issns', 'diamond_ranked_journals', 'doaj_downloaded', 'scimago_edition']);
    assert.deepEqual(data.projects, [], 'the projects are private: the public file never carries them');
    assert.ok(data.journals.length > 0);
});

test('the public file carries no project data, only the journals and themes the page needs', () => {
    assert.deepEqual(data.projects, []);
    assert.ok(Object.keys(data.themes).length > 0);
    const text = JSON.stringify(data);
    assert.equal(/proj_\d{3}/.test(text), false, 'no project id is left in the public file');
});

test('every journal has a quartile and the fields the cards and the table show', () => {
    for (const journal of [...data.journals, ...catalog]) {
        assert.equal(typeof journal.id, 'string');
        assert.equal(typeof journal.title, 'string');
        assert.ok(['Q1', 'Q2', 'Q3', 'Q4'].includes(journal.quartile));
        assert.ok(Array.isArray(journal.languages));
        assert.ok(Array.isArray(journal.categories));
        assert.ok(Array.isArray(journal.templates));
    }
});

test('the catalog is the on-demand list of every ranked diamond journal', () => {
    assert.ok(catalog.length >= data.journals.length);
    const ids = new Set(catalog.map((journal) => journal.id));
    assert.equal(ids.size, catalog.length);
});
