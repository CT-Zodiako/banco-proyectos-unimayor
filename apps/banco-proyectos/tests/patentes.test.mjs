import test from 'node:test';
import assert from 'node:assert/strict';
import { FACETS, safeHttpsUrl, field, filterPatents, sortPatents, countBy, priorityRank } from '../src/lib/patentes.js';

const A = { id: 'SBC-2', source: 'idea', area: 'SBC-IoT', familia: 'F1', titulo: 'Beta sensor', proteccion: 'Modelo de utilidad', probabilidad: 'Media', indice: 60, data: { Puntaje: '60', Problema: 'Ruido en la medición' } };
const B = { id: 'SBC-10', source: 'idea', area: 'AIoT', familia: 'F1', titulo: 'Alfa algoritmo', proteccion: 'Patente de invención', probabilidad: 'Alta', indice: 90, data: { Puntaje: '90' } };
const C = { id: 'proj_001', source: 'linea', area: 'AIoT', familia: 'F2', titulo: 'Gamma línea', proteccion: 'Patente de invención', probabilidad: 'Alta', indice: 75, data: { Puntaje: '75', 'Problema científico': 'Deriva térmica' } };
const ALL = [A, B, C];

test('field returns the first non-empty column and an empty string otherwise', () => {
    assert.equal(field(A, 'Nada', 'Problema'), 'Ruido en la medición');
    assert.equal(field(A, 'Inexistente'), '');
});

test('search ignores accents and case and also reads the problem', () => {
    assert.deepEqual(filterPatents(ALL, { query: 'MEDICION' }).map((i) => i.id), ['SBC-2']);
    assert.deepEqual(filterPatents(ALL, { query: 'deriva termica' }).map((i) => i.id), ['proj_001']);
});

test('filters combine (AND between groups, OR inside a group)', () => {
    assert.deepEqual(filterPatents(ALL, { probabilities: ['Alta'], areas: ['AIoT'], sources: ['linea'] }).map((i) => i.id), ['proj_001']);
    assert.deepEqual(filterPatents(ALL, { protections: ['Modelo de utilidad', 'Patente de invención'] }).length, 3);
    assert.equal(filterPatents(ALL, {}).length, 3);
});

test('sorting: probability index by default, score, title A-Z, code with numeric order', () => {
    assert.deepEqual(sortPatents(ALL, 'probabilidad').map((i) => i.id), ['SBC-10', 'proj_001', 'SBC-2']);
    assert.deepEqual(sortPatents(ALL, 'puntaje').map((i) => i.id), ['SBC-10', 'proj_001', 'SBC-2']);
    assert.deepEqual(sortPatents(ALL, 'titulo').map((i) => i.id), ['SBC-10', 'SBC-2', 'proj_001']);
    assert.deepEqual(sortPatents(ALL, 'id').map((i) => i.id), ['SBC-2', 'SBC-10', 'proj_001']);
    assert.deepEqual(ALL.map((i) => i.id), ['SBC-2', 'SBC-10', 'proj_001'], 'does not mutate its input');
});

test('counts and priority ranks', () => {
    assert.equal(countBy(ALL, (i) => i.area).get('AIoT'), 2);
    assert.equal(priorityRank('Alta'), 3);
    assert.equal(priorityRank('x'), 0);
});

import { buildEmojiResolver, labelOf } from '../src/lib/patentes.js';

test('emoji: a line takes its project emoji, an idea the most common one of its area, else a bulb', () => {
    const index = [
        { id: 'proj_001', titulo: '🌾 Proyecto 1: Uno', area: 'AIoT' },
        { id: 'proj_002', titulo: '🌿 Proyecto 2: Dos', area: 'AIoT' },
        { id: 'proj_003', titulo: '🌿 Proyecto 3: Tres', area: 'AIoT' },
    ];
    const emoji = buildEmojiResolver(index);
    assert.equal(emoji({ id: 'proj_001', area: 'AIoT' }), '🌾');
    assert.equal(emoji({ id: 'SBC-1', area: 'AIoT' }), '🌿');
    assert.equal(emoji({ id: 'SBC-2', area: 'Otra' }), '💡');
    assert.equal(labelOf({ id: 'proj_002', source: 'linea' }, index), 'Proyecto 2');
    assert.equal(labelOf({ id: 'SBC-1', source: 'idea' }, index), 'Idea SBC-1');
});

test('only https links to Google Patents are rendered', () => {
    assert.equal(safeHttpsUrl('https://patents.google.com/patent/US9409649B2/en'), true);
    assert.equal(safeHttpsUrl('http://patents.google.com/patent/US1/en'), false);
    assert.equal(safeHttpsUrl('https://evil.example/patent/US1'), false);
    assert.equal(safeHttpsUrl('javascript:alert(1)'), false);
    assert.equal(safeHttpsUrl(undefined), false);
});

const LINE = { id: 'proj_1', source: 'linea', familia: 'Salud y bioingeniería', area: 'A', titulo: 'L', data: { Nivel: 'Avanzado', Sector: 'Salud - Equipos hospitalarios', Riesgo: 'Alto', 'Duración (meses)': 24 } };
const IDEA = { id: 'X-1', source: 'idea', familia: 'IoT y sistemas embebidos', area: 'B', titulo: 'I', data: { Riesgo: 'Bajo', 'Duración (meses)': 12 }, contenido: { nivel: 'Intermedio' } };

test('facets read the same fields for ideas and lines', () => {
    assert.equal(FACETS.nivel.pick(LINE), 'Avanzado');
    assert.equal(FACETS.nivel.pick(IDEA), 'Intermedio');
    assert.equal(FACETS.sector.pick(LINE), 'Salud');
    assert.equal(FACETS.sector.pick(IDEA), '');
    assert.equal(FACETS.duracion.pick(LINE), '19 a 24 meses');
    assert.equal(FACETS.duracion.pick(IDEA), 'Hasta 18 meses');
    assert.equal(FACETS.riesgo.pick(IDEA), 'Bajo');
});

test('filtering by the new facets combines with AND and an empty facet keeps everything', () => {
    const items = [LINE, IDEA];
    assert.deepEqual(filterPatents(items, { facets: { riesgo: ['Alto'] } }), [LINE]);
    assert.deepEqual(filterPatents(items, { facets: { familia: ['IoT y sistemas embebidos'], duracion: ['Hasta 18 meses'] } }), [IDEA]);
    assert.deepEqual(filterPatents(items, { facets: { sector: ['Salud'] } }), [LINE]);
    assert.deepEqual(filterPatents(items, { facets: { riesgo: ['Alto'], nivel: ['Intermedio'] } }), []);
    assert.deepEqual(filterPatents(items, { facets: { riesgo: [] } }), items);
    assert.deepEqual(filterPatents(items, {}), items);
});
