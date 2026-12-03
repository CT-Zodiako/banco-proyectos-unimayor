// Pure helpers of the patent bank («Proyectos de patentes»): field access, filters, sorting, paging.
// An item is { id, source: 'idea' | 'linea', area, familia, titulo, proteccion, data: { <spreadsheet column>: text } }.
export const SOURCES = { idea: 'Idea del laboratorio', linea: 'Línea de investigación' };
export const PRIORITIES = ['Alta', 'Media', 'Baja'];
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
