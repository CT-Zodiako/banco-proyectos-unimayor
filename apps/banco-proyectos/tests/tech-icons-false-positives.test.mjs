// S4 (T2): single-letter languages (C, R) must not match units, superscripts, hyphenated model names or «c/».
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTechIcon } from '../src/lib/tech-icons.js';

const slug = (name, kind = 'software') => { const r = resolveTechIcon(name, kind); return r.type === 'brand' ? r.slug : r.category; };

test('hyphenated model names are not the R or C languages', () => {
    for (const name of ['Faster R-CNN', 'Mask R-CNN', 'Fuzzy C-Means']) assert.notEqual(slug(name), name.includes('R-') ? 'r' : 'c', name);
});
test('superscripts and temperature signs are not languages', () => {
    for (const [name, bad] of [['Protocolo I²C', 'c'], ['Métrica R²', 'r'], ['Control de temperatura 40 ºC', 'c'], ['Rango 0–100 ℃', 'c'], ['Firmware 0-40°C', 'c']]) assert.notEqual(slug(name), bad, name);
});
test('«c/» means «con»: the named brand wins', () => {
    assert.equal(slug('Servidor c/ Docker'), 'docker');
});
test('the real languages still match', () => {
    assert.equal(slug('C'), 'c'); assert.equal(slug('Lenguaje C'), 'c'); assert.equal(slug('R (lenguaje)'), 'r'); assert.equal(slug('C++'), 'cplusplus');
});

// Advisories of the same review.
test('the model names above get the AI category', () => {
    for (const name of ['Faster R-CNN', 'Mask R-CNN', 'Fuzzy C-Means', 'Inteligencia artificial', 'Inteligencia Artificial embebida']) assert.equal(slug(name), 'ai', name);
});
test('«C/C++» is C++, the more specific language', () => {
    assert.equal(slug('C/C++'), 'cplusplus');
    assert.equal(slug('Firmware en C / C++'), 'cplusplus');
});
test('the added brands of simple-icons 16.41 match their names', () => {
    const cases = [
        ['JavaScript', 'javascript'], ['HTML5', 'html5'], ['HTML y CSS', 'html5'], ['CSS3', 'css'], ['MySQL', 'mysql'], ['PHP 8', 'php'],
        ['Kotlin', 'kotlin'], ['Dart', 'dart'], ['Go', 'go'], ['Golang', 'go'], ['Servicio en Go', 'go'], ['Rust', 'rust'], ['GitLab CI', 'gitlab'],
        ['RStudio', 'rstudioide'], ['Tinkercad', 'tinkercad'],
    ];
    for (const [name, expected] of cases) assert.equal(slug(name), expected, name);
    assert.equal(slug('Tinkercad Circuits', 'hardware'), 'tinkercad');
});
test('«Go» and «Rust» only as whole software names: not inside Spanish words, «go-kart» or the hardware table', () => {
    for (const name of ['Contador de gol', 'Chasis robusto', 'Go-kart eléctrico', 'Acabado rústico', 'Gobierno digital', 'Rustico', 'Tarea Go/No-Go', 'Paradigma go / no go']) {
        const found = slug(name);
        assert.ok(found !== 'go' && found !== 'rust', `${name} became ${found}`);
        const hardware = slug(name, 'hardware');
        assert.ok(hardware !== 'go' && hardware !== 'rust', `${name} (hardware) became ${hardware}`);
    }
    assert.notEqual(slug('Go', 'hardware'), 'go');
    assert.notEqual(slug('Rust', 'hardware'), 'rust');
});
