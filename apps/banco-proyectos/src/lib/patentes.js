// Pure helpers of the patent bank («Proyectos de patentes»): field access, filters, sorting, paging.
// An item is { id, source: 'idea' | 'linea', area, familia, titulo, proteccion, data: { <spreadsheet column>: text } }.
export const SOURCES = { idea: 'Idea nueva', linea: 'Línea de investigación' };
// Probability that the project is patentable, from the prior-art screening (see odd/tasks/patentes-triage.md).
export const PROBABILITIES = ['Alta', 'Media', 'Baja'];
export const SORTS = [
    { value: 'probabilidad', label: 'Mayor probabilidad' },
    { value: 'puntaje', label: 'Mayor puntaje' },
    { value: 'titulo', label: 'Título (A-Z)' },
    { value: 'id', label: 'Código' },
];
export const DEFAULT_SORT = 'probabilidad';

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

// Extra facets of the patent bank (ideas and lines share them). `pick(item)` gives the value of the item or '' when it has none
// (the sector exists only for the research lines, so filtering by it leaves the ideas out).
const durationBucket = (item) => {
    const months = Number.parseFloat(field(item, 'Duración (meses)'));
    if (!Number.isFinite(months)) return '';
    if (months <= 18) return 'Hasta 18 meses';
    return months <= 24 ? '19 a 24 meses' : 'Más de 24 meses';
};
export const DURATIONS = ['Hasta 18 meses', '19 a 24 meses', 'Más de 24 meses'];
export const RISKS = ['Bajo', 'Medio', 'Alto'];
export const LEVELS = ['Intermedio', 'Intermedio-Avanzado', 'Avanzado'];
export const FACETS = {
    familia: { title: 'Familia', hint: 'El gran tema técnico del proyecto.', pick: (item) => item.familia ?? '' },
    nivel: { title: 'Nivel', hint: 'Qué tan avanzado es el proyecto.', pick: (item) => field(item, 'Nivel') || item.contenido?.nivel || '' },
    sector: { title: 'Sector', hint: 'Dónde se aplica (solo las líneas de investigación lo indican).', pick: (item) => field(item, 'Sector').split(' - ')[0].trim() },
    riesgo: { title: 'Riesgo', hint: 'Riesgo técnico principal del proyecto.', pick: (item) => field(item, 'Riesgo') },
    duracion: { title: 'Duración', hint: 'Meses estimados para desarrollarlo.', pick: durationBucket },
};
export const FACET_KEYS = Object.keys(FACETS);

export const filterPatents = (items, { query = '', sources = [], protections = [], probabilities = [], areas = [], facets = {} } = {}) => {
    const q = normalize(query).trim();
    return items.filter((item) => (!sources.length || sources.includes(item.source))
        && (!protections.length || protections.includes(item.proteccion))
        && (!probabilities.length || probabilities.includes(item.probabilidad))
        && (!areas.length || areas.includes(item.area))
        && FACET_KEYS.every((key) => !facets[key]?.length || facets[key].includes(FACETS[key].pick(item)))
        && (!q || normalize(`${item.id} ${item.titulo} ${item.area} ${item.familia} ${problemOf(item)} ${field(item, 'Tecnologías clave')}`).includes(q)));
};

export const sortPatents = (items, sort) => {
    const list = [...items];
    if (sort === 'titulo') return list.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
    if (sort === 'id') return list.sort((a, b) => a.source.localeCompare(b.source) || a.id.localeCompare(b.id, 'es', { numeric: true }));
    if (sort === 'puntaje') return list.sort((a, b) => scoreOf(b) - scoreOf(a) || a.id.localeCompare(b.id, 'es', { numeric: true }));
    // «probabilidad»: the screening index (probability of being patentable), then the score
    return list.sort((a, b) => (b.indice ?? 0) - (a.indice ?? 0) || scoreOf(b) - scoreOf(a) || a.id.localeCompare(b.id, 'es', { numeric: true }));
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

// Links of the prior-art block come from the data: only https links to Google Patents are rendered.
export const safeHttpsUrl = (value) => {
    try {
        const url = new URL(String(value));
        return url.protocol === 'https:' && url.hostname === 'patents.google.com';
    } catch { return false; }
};
