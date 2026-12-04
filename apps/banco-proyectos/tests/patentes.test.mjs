import test from 'node:test';
import assert from 'node:assert/strict';
import { field, filterPatents, sortPatents, countBy, priorityRank } from '../src/lib/patentes.js';

const A = { id: 'SBC-2', source: 'idea', area: 'SBC-IoT', familia: 'F1', titulo: 'Beta sensor', proteccion: 'Modelo de utilidad', data: { Puntaje: '60', Prioridad: 'Media', Problema: 'Ruido en la medición' } };
const B = { id: 'SBC-10', source: 'idea', area: 'AIoT', familia: 'F1', titulo: 'Alfa algoritmo', proteccion: 'Patente de invención', data: { Puntaje: '90', Prioridad: 'Alta' } };
const C = { id: 'proj_001', source: 'linea', area: 'AIoT', familia: 'F2', titulo: 'Gamma línea', proteccion: 'Patente de invención', data: { Puntaje: '75', Prioridad: 'Alta', 'Problema científico': 'Deriva térmica' } };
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
    assert.deepEqual(filterPatents(ALL, { priorities: ['Alta'], areas: ['AIoT'], sources: ['linea'] }).map((i) => i.id), ['proj_001']);
    assert.deepEqual(filterPatents(ALL, { protections: ['Modelo de utilidad', 'Patente de invención'] }).length, 3);
    assert.equal(filterPatents(ALL, {}).length, 3);
});

test('sorting: score desc by default, title A-Z, code with numeric order', () => {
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

import { effectivePriorities, priorityParams } from '../src/lib/patentes.js';

test('priority starts on Alta + Media; «todas» shows every priority', () => {
    assert.deepEqual(effectivePriorities([]), ['Alta', 'Media']);
    assert.deepEqual(effectivePriorities(['todas']), []);
    assert.deepEqual(effectivePriorities(['Baja']), ['Baja']);
});

test('priority choices are stored in their shortest URL form', () => {
    assert.deepEqual(priorityParams(['Media', 'Alta']), []);
    assert.deepEqual(priorityParams(['Alta', 'Media', 'Baja']), ['todas']);
    assert.deepEqual(priorityParams([]), ['todas']);
    assert.deepEqual(priorityParams(['Alta']), ['Alta']);
});
