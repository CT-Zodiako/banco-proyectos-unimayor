// Pure helpers of the patent bank («Proyectos de patentes»): field access, filters, sorting, paging.
// An item is { id, source: 'idea' | 'linea', area, familia, titulo, proteccion, data: { <spreadsheet column>: text } }.
export const SOURCES = { idea: 'Idea del laboratorio', linea: 'Línea de investigación' };
export const PRIORITIES = ['Alta', 'Media', 'Baja'];
// The list starts on the most patentable projects: «Alta» and «Media». `prioridad=todas` in the URL shows every priority.
export const DEFAULT_PRIORITIES = ['Alta', 'Media'];
export const ALL_PRIORITIES = 'todas';

// Priorities in the URL → priorities to filter by ([] = no priority filter).
export const effectivePriorities = (values) => {
    if (values.includes(ALL_PRIORITIES)) return [];
    return values.length ? values : DEFAULT_PRIORITIES;
};

// The URL values to store for a chosen list; the default list and «no filter» are stored in their short forms.
export const priorityParams = (chosen) => {
    const same = (a, b) => a.length === b.length && a.every((v) => b.includes(v));
    if (same(chosen, DEFAULT_PRIORITIES)) return [];
    if (chosen.length === 0 || chosen.length === PRIORITIES.length) return [ALL_PRIORITIES];
    return chosen;
};

export const SORTS = [
    { value: 'puntaje', label: 'Mayor puntaje' },
    { value: 'titulo', label: 'Título (A-Z)' },
    { value: 'id', label: 'Código' },
];
export const DEFAULT_SORT = 'puntaje';

export const normalize = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// First non-empty value among the given spreadsheet columns (ideas and lines name some columns differently).
export const field = (item, ...keys) => {
    for (const key of keys) {
        const value = item.data?.[key];
        if (value !== undefined && value !== null && String(value).trim() !== '') return String(value).trim();
    }
    return '';
};

export const priorityRank = (priority) => ({ Alta: 3, Media: 2, Baja: 1 })[priority] ?? 0;
export const scoreOf = (item) => Number.parseFloat(field(item, 'Puntaje')) || 0;
export const problemOf = (item) => field(item, 'Problema', 'Problema científico');

export const filterPatents = (items, { query = '', sources = [], protections = [], priorities = [], areas = [] } = {}) => {
    const q = normalize(query).trim();
    return items.filter((item) => (!sources.length || sources.includes(item.source))
        && (!protections.length || protections.includes(item.proteccion))
        && (!priorities.length || priorities.includes(field(item, 'Prioridad')))
        && (!areas.length || areas.includes(item.area))
        && (!q || normalize(`${item.id} ${item.titulo} ${item.area} ${item.familia} ${problemOf(item)} ${field(item, 'Tecnologías clave')}`).includes(q)));
};

export const sortPatents = (items, sort) => {
    const list = [...items];
    if (sort === 'titulo') return list.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
    if (sort === 'id') return list.sort((a, b) => a.source.localeCompare(b.source) || a.id.localeCompare(b.id, 'es', { numeric: true }));
    return list.sort((a, b) => scoreOf(b) - scoreOf(a) || a.id.localeCompare(b.id, 'es', { numeric: true }));
};

// Counts of each value of `pick(item)`, sorted by name.
export const countBy = (items, pick) => {
    const counts = new Map();
    for (const item of items) {
        const value = pick(item);
        if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return counts;
};

// Emoji of each item, like the project bank: a line takes the emoji of its project; an idea takes the most common
// emoji of the projects of its area (or a bulb). `index` is the light projects index ({ id, titulo, area }).
export const buildEmojiResolver = (index = []) => {
    const emojiOf = (titulo) => {
        const first = String(titulo ?? '').trim().split(' ')[0];
        return first && first.length <= 4 ? first : '';
    };
    const byId = new Map();
    const perArea = new Map();
    for (const project of index) {
        const emoji = emojiOf(project.titulo);
        if (!emoji) continue;
        byId.set(project.id, emoji);
        const counts = perArea.get(project.area) ?? new Map();
        counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
        perArea.set(project.area, counts);
    }
    const byArea = (area) => [...(perArea.get(area) ?? [])].sort((a, b) => b[1] - a[1])[0]?.[0];
    return (item) => byId.get(item.id) ?? byArea(item.area) ?? '💡';
};

// «Proyecto 12» for a line (its project number), «Idea SBC-1» for an idea.
export const labelOf = (item, index = []) => {
    if (item.source !== 'linea') return `Idea ${item.id}`;
    const number = String(index.find((p) => p.id === item.id)?.titulo ?? '').match(/Proyecto\s+(\d+)/)?.[1];
    return number ? `Proyecto ${number}` : item.id;
};
