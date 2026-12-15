// T2 of odd/tasks/version-e-iconos.md: the brand logos ship as a slim generated module (src/lib/tech-icons-data.js: only the
// title, hex and path of each brand the resolver uses), written by scripts/build-tech-icons.mjs from the simple-icons package,
// which is only a build-time tool. CI regenerates the file and fails when the committed copy is stale.
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as simpleIcons from 'simple-icons';
import { brandNames, renderTechIconsModule, simpleIconsVersion } from '../scripts/build-tech-icons.mjs';
import * as data from '../src/lib/tech-icons-data.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const resolverSource = read('../src/lib/tech-icons.js');

test('the committed src/lib/tech-icons-data.js is the generator output for the installed simple-icons', () => {
    const expected = renderTechIconsModule(brandNames(resolverSource), simpleIcons, simpleIconsVersion());
    assert.ok(read('../src/lib/tech-icons-data.js') === expected, 'src/lib/tech-icons-data.js is out of date: run npm run build:tech-icons');
});

test('the generated file says it is generated, CC0 and from which simple-icons version', () => {
    const header = read('../src/lib/tech-icons-data.js').split('\n').slice(0, 6).join('\n');
    assert.match(header, /GENERATED/);
    assert.match(header, /CC0/);
    assert.match(header, new RegExp(`simple-icons ${simpleIconsVersion().replace(/\./g, '\\.')}`));
    assert.match(header, /npm run build:tech-icons/);
});

test('every brand the resolver imports is in the data with only its title, a 6-hex color and a path', () => {
    const names = brandNames(resolverSource);
    assert.equal(names.length, 124);
    assert.deepEqual(Object.keys(data).sort(), [...names].sort());
    for (const name of names) {
        const icon = data[name];
        assert.deepEqual(Object.keys(icon), ['title', 'hex', 'path'], name);
        assert.ok(icon.title.length > 0, name);
        assert.match(icon.hex, /^[0-9A-F]{6}$/, name);
        assert.match(icon.path, /^[Mm]/, name); // an SVG path starts with a moveto
        assert.equal(icon.path, simpleIcons[name].path, name);
    }
});

test('the app no longer bundles simple-icons: the resolver reads the slim data and the package is a dev dependency', () => {
    assert.doesNotMatch(resolverSource, /from 'simple-icons'/);
    assert.match(resolverSource, /from '\.\/tech-icons-data\.js'/);
    const pkg = JSON.parse(read('../package.json'));
    assert.equal(pkg.dependencies['simple-icons'], undefined);
    assert.ok(pkg.devDependencies['simple-icons']);
    assert.equal(pkg.scripts['build:tech-icons'], 'node scripts/build-tech-icons.mjs');
});

test('the generator refuses a name that simple-icons does not have (no invented logos)', () => {
    assert.throws(() => renderTechIconsModule(['siNotARealBrand'], simpleIcons, '1.0.0'), /siNotARealBrand/);
});
