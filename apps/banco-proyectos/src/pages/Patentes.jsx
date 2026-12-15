import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { m, useReducedMotion } from 'framer-motion';
import { BookOpen, CalendarDays, Check, ChevronDown, Clock, Layers, Search, ShieldCheck, SlidersHorizontal, Target, Gauge } from 'lucide-react';
import { LevelDots } from '../components/ProjectCard';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useProjectsIndex } from '../hooks/useProjects';
import { bankLoader } from '../lib/auth';
import { BANKS } from '../lib/banks';
import { paginate } from '../lib/catalog';
import { eventsForProjectUrl, wherePublishUrl } from '../lib/links';
import {
    DEFAULT_SORT, DURATIONS, FACETS, FACET_KEYS, LEVELS, PROBABILITIES, RISKS, buildEmojiResolver, labelOf, SORTS, SOURCES, countBy, field, filterPatents, priorityRank, problemOf, sortPatents,
} from '../lib/patentes';

const PAGE_SIZE = 12;

const pageWindow = (page, pages) => {
    const wanted = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
    const sorted = [...wanted].sort((a, b) => a - b);
    return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1] > 1 ? ['…', n] : [n]));
};

export const PatentCard = ({ item, emoji, label }) => {
    const reduceMotion = useReducedMotion();
    const titleId = `patent-title-${item.id}`;
    const probability = item.probabilidad;
    const duration = field(item, 'Duración (meses)');
    return (
        <m.article
            aria-labelledby={titleId}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={reduceMotion ? undefined : { y: -4 }}
            className="bg-white rounded-2xl border border-gray-200 hover:border-sem-area-line shadow-sm hover:shadow-xl transition-shadow duration-300 p-5 flex flex-col gap-3.5"
        >
            <div className="flex gap-3.5">
                <div className="w-[52px] h-[52px] bg-blue-50 rounded-2xl flex items-center justify-center text-[26px] flex-shrink-0" aria-hidden="true">
                    {emoji}
                </div>
                <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-sem-text-2">{label}</p>
                    <h3 id={titleId} className="mt-px text-[18px] leading-[1.3] font-bold text-gray-900 line-clamp-3">
                        <Link to={`/patente/${encodeURIComponent(item.id)}`} className="hover:text-institutional-blue hover:underline hover:underline-offset-[3px] focus-ring rounded">
                            {item.titulo}
                        </Link>
                    </h3>
                </div>
            </div>

            {problemOf(item) && (
                <p className="text-sm leading-normal text-sem-text-2 line-clamp-2">
                    <b className="font-bold text-gray-700">Problema:</b> {problemOf(item)}
                </p>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
                <span className="badge badge-area" data-tip="Área: la línea técnica del proyecto">
                    <Layers size={15} aria-hidden="true" className="flex-none" />
                    <span className="sr-only">Área: </span>{item.area}
                </span>
                {item.proteccion && (
                    <span className="badge badge-sector" data-tip="Protección sugerida">
                        <ShieldCheck size={15} aria-hidden="true" className="flex-none" />
                        <span className="sr-only">Protección: </span>{item.proteccion}
                    </span>
                )}
                {probability && (
                    <span className="badge badge-level" data-tip={`Probabilidad ${probability.toLowerCase()} de ser patentable`}>
                        <LevelDots rank={priorityRank(probability)} />
                        <span className="sr-only">Probabilidad de patente: </span>{probability}
                    </span>
                )}
            </div>

            <div className="mt-auto pt-3.5 border-t border-gray-100 flex flex-col gap-3">
                <ul aria-label="Datos del proyecto" className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13.5px] text-gray-700">
                    {field(item, 'Puntaje') && (
                        <li className="inline-flex items-center gap-1.5" data-tip="Puntaje de priorización (0-100)">
                            <Gauge size={16} aria-hidden="true" className="text-sem-text-2" />
                            <span>Puntaje <b className="font-bold text-gray-900">{field(item, 'Puntaje')}</b></span>
                        </li>
                    )}
                    {field(item, 'Afinidad (1-5)') && (
                        <li className="inline-flex items-center gap-1.5" data-tip="Afinidad con el laboratorio (1-5)">
                            <Target size={16} aria-hidden="true" className="text-sem-text-2" />
                            <span>Afinidad <b className="font-bold text-gray-900">{field(item, 'Afinidad (1-5)')}</b></span>
                        </li>
                    )}
                    {duration && (
                        <li className="inline-flex items-center gap-1.5" data-tip="Duración estimada">
                            <Clock size={16} aria-hidden="true" className="text-sem-text-2" />
                            <span>{duration} meses</span>
                        </li>
                    )}
                </ul>
                <div className="flex flex-wrap gap-2">
                    {item.source === 'linea' && (
                        <>
                            <Link to={eventsForProjectUrl(item.id)} className="btn btn-events" data-tip="Congresos y convocatorias afines a este proyecto">
                                <span className="type-ico" aria-hidden="true"><CalendarDays size={14} /></span>
                                Ver eventos<span className="sr-only"> del proyecto {item.titulo}</span>
                            </Link>
                            <Link to={wherePublishUrl(item.id)} className="btn btn-journals" data-tip="Revistas donde podrías publicar este proyecto">
                                <span className="type-ico" aria-hidden="true"><BookOpen size={14} /></span>
                                Dónde publicar<span className="sr-only"> del proyecto {item.titulo}</span>
                            </Link>
                        </>
                    )}
                    <Link to={`/patente/${encodeURIComponent(item.id)}`} className={`btn focus-ring ${item.source === 'linea' ? 'btn-secondary' : 'btn-primary'}`}>
                        Ver detalle<span className="sr-only"> de {item.titulo}</span>
                    </Link>
                </div>
            </div>
        </m.article>
    );
};

const Chip = ({ pressed, onClick, children, count }) => (
    <button type="button" aria-pressed={pressed} onClick={onClick} className="chip">
        <Check size={15} aria-hidden="true" className="chip-check flex-none" />
        {children}
        {count !== undefined && <span className="chip-count">{count}</span>}
    </button>
);

const FilterGroup = ({ title, hint, children }) => (
    <fieldset className="mt-5 pt-[18px] border-0 border-t border-gray-200 min-w-0">
        <legend className="float-left w-full p-0"><h3 className="text-[15px] font-bold text-gray-900">{title}</h3></legend>
        <p className="field-hint clear-both mb-2.5">{hint}</p>
        {children}
    </fieldset>
);

// «Proyectos de patentes»: the patent bank (ideas and research lines) with the same catalog layout as the project bank.
// It is read from Firestore only after sign-in (the route is wrapped in RequireInstitutional and the rules enforce the same).
const Patentes = () => {
    useDocumentTitle(BANKS.patentes.label);
    const [params, setParams] = useSearchParams();
    const [items, setItems] = useState(null);
    const [error, setError] = useState(false);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const resultsRef = useRef(null);
    const headingRef = useRef(null);

    const load = useCallback(() => {
        setError(false);
        bankLoader.load('patentes').then(setItems, () => setError(true));
    }, []);
    useEffect(() => { load(); }, [load]);

    const query = params.get('q') ?? '';
    const sources = useMemo(() => params.getAll('tipo'), [params]);
    const protections = useMemo(() => params.getAll('proteccion'), [params]);
    const probabilities = useMemo(() => params.getAll('probabilidad'), [params]);
    const areas = useMemo(() => params.getAll('area'), [params]);
    const facets = useMemo(() => Object.fromEntries(FACET_KEYS.map((key) => [key, params.getAll(key)])), [params]);
    const sort = SORTS.some((s) => s.value === params.get('orden')) ? params.get('orden') : DEFAULT_SORT;

    const update = (mutate, { keepPage = false } = {}) => {
        const next = new URLSearchParams(params);
        mutate(next);
        if (!keepPage) next.delete('pagina');
        setParams(next, { replace: true });
    };
    const setSingle = (key, value) => update((next) => (value ? next.set(key, value) : next.delete(key)));
    const toggleMulti = (key, value) => update((next) => {
        const values = next.getAll(key);
        next.delete(key);
        (values.includes(value) ? values.filter((v) => v !== value) : [...values, value]).forEach((v) => next.append(key, v));
    });
    const clearAll = () => {
        setParams(sort === DEFAULT_SORT ? {} : { orden: sort }, { replace: true });
        headingRef.current?.focus({ preventScroll: true });
    };

    const { projects: index } = useProjectsIndex();
    const emojiOf = useMemo(() => buildEmojiResolver(index), [index]);
    const all = useMemo(() => items ?? [], [items]);
    const filtered = useMemo(
        () => sortPatents(filterPatents(all, { query, sources, protections, probabilities, areas, facets }), sort),
        [all, query, sources, protections, probabilities, areas, facets, sort],
    );
    // Counts reflect the other filters, so each option tells how many results it would give.
    const areaCounts = useMemo(() => countBy(filterPatents(all, { query, sources, protections, probabilities, facets }), (i) => i.area), [all, query, sources, protections, probabilities, facets]);
    const sourceCounts = useMemo(() => countBy(filterPatents(all, { query, protections, probabilities, areas, facets }), (i) => i.source), [all, query, protections, probabilities, areas, facets]);
    const protectionCounts = useMemo(() => countBy(filterPatents(all, { query, sources, probabilities, areas, facets }), (i) => i.proteccion), [all, query, sources, probabilities, areas, facets]);
    const probabilityCounts = useMemo(() => countBy(filterPatents(all, { query, sources, protections, areas, facets }), (i) => i.probabilidad), [all, query, sources, protections, areas, facets]);
    const allAreas = useMemo(() => [...countBy(all, (i) => i.area).keys()].sort((a, b) => a.localeCompare(b, 'es')), [all]);
    // Options of each extra facet come from the data; the counts of one facet ignore its own selection.
    const facetOptions = useMemo(() => Object.fromEntries(FACET_KEYS.map((key) => {
        const counts = countBy(filterPatents(all, { query, sources, protections, probabilities, areas, facets: { ...facets, [key]: [] } }), FACETS[key].pick);
        const fixed = { riesgo: RISKS, duracion: DURATIONS, nivel: LEVELS }[key];
        const names = fixed ?? [...countBy(all, FACETS[key].pick).keys()].sort((a, b) => (key === 'sector' ? (countBy(all, FACETS.sector.pick).get(b) - countBy(all, FACETS.sector.pick).get(a)) : 0) || a.localeCompare(b, 'es'));
        return [key, names.map((name) => ({ name, count: counts.get(name) ?? 0 }))];
    })), [all, query, sources, protections, probabilities, areas, facets]);
    const allProtections = useMemo(() => [...countBy(all, (i) => i.proteccion).keys()].sort((a, b) => a.localeCompare(b, 'es')), [all]);

    const { items: pageItems, page, pages } = paginate(filtered, params.get('pagina'), PAGE_SIZE);
    const goToPage = (n) => {
        update((next) => (n > 1 ? next.set('pagina', String(n)) : next.delete('pagina')), { keepPage: true });
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const activeCount = [query, ...sources, ...protections, ...probabilities, ...areas, ...FACET_KEYS.flatMap((key) => facets[key])].filter(Boolean).length;
    const one = filtered.length === 1;

    return (
        <div className="pb-8 pt-0">
            <div className="mb-6">
                <h1 className="text-3xl font-extrabold leading-tight text-gray-900 mb-1.5">{BANKS.patentes.label}</h1>
                <p className="text-[15px] text-sem-text-2">
                    {items ? <><strong className="text-institutional-blue">{items.length} proyectos</strong> con potencial de protección · acceso restringido</> : 'Cargando…'}
                </p>
                <p className="mt-1.5 max-w-[62ch] text-[14.5px] text-gray-700">
                    Los proyectos con mayor probabilidad de ser patentables, según el estudio de patentabilidad MEPAT-U (filtro de exclusiones, búsqueda en tres niveles y una rúbrica de puntaje). Elige una probabilidad, un tipo o un área y abre un proyecto para ver su detalle.
                </p>
            </div>

            {error && (
                <div role="alert" className="text-gray-900 space-y-2">
                    <p>No se pudieron cargar los proyectos de patentes. Intenta de nuevo.</p>
                    <button type="button" onClick={load} className="btn btn-secondary focus-ring">Reintentar</button>
                </div>
            )}

            {items && (
                <>
                    <button
                        type="button"
                        onClick={() => setFiltersOpen((open) => !open)}
                        aria-expanded={filtersOpen}
                        aria-controls="patent-filters"
                        className="min-[960px]:hidden w-full mb-3 flex items-center gap-2.5 min-h-[48px] px-4 rounded-xl border border-sem-control-line bg-white text-base font-bold text-gray-900 focus-ring"
                    >
                        <SlidersHorizontal size={16} aria-hidden="true" />
                        Filtros
                        {activeCount > 0 && <span className="count-badge">{activeCount} activos</span>}
                        <ChevronDown size={18} aria-hidden="true" className={`ml-auto text-sem-text-2 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
                    </button>

                    <div className="grid grid-cols-1 min-[960px]:grid-cols-[300px_minmax(0,1fr)] gap-7 items-start">
                        <div id="patent-filters" className={`${filtersOpen ? 'block' : 'hidden'} min-[960px]:block min-[960px]:sticky min-[960px]:top-24 min-[960px]:max-h-[calc(100vh-7rem)] min-[960px]:overflow-y-auto`}>
                            <aside aria-label="Filtros" className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5">
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <h2 className="text-lg font-extrabold text-gray-900">Filtros</h2>
                                    <span className={activeCount > 0 ? 'count-badge' : 'count-pill'}>{activeCount > 0 ? `${activeCount} activos` : 'Sin filtros activos'}</span>
                                </div>
                                <p className="mb-4 text-[13px] text-sem-text-2">Combina búsqueda, tipo, protección, probabilidad, área, familia, nivel, sector, riesgo y duración. Los números indican cuántos proyectos hay en cada opción.</p>

                                <div>
                                    <label htmlFor="patent-search" className="field-label">Buscar</label>
                                    <p id="patent-search-hint" className="field-hint">Busca en títulos, problemas y tecnologías.</p>
                                    <div className="relative">
                                        <Search className="absolute left-[13px] top-1/2 -mt-2 text-sem-text-2" size={16} aria-hidden="true" />
                                        <input
                                            id="patent-search"
                                            type="search"
                                            value={query}
                                            onChange={(e) => setSingle('q', e.target.value)}
                                            placeholder="Sensor, algoritmo, método"
                                            aria-describedby="patent-search-hint"
                                            className="field-input"
                                        />
                                    </div>
                                </div>

                                <FilterGroup title="Tipo" hint="Idea nueva o línea de un proyecto de investigación.">
                                    <div className="flex flex-wrap gap-2">
                                        {Object.entries(SOURCES).map(([value, label]) => (
                                            <Chip key={value} pressed={sources.includes(value)} onClick={() => toggleMulti('tipo', value)} count={sourceCounts.get(value) ?? 0}>{label}</Chip>
                                        ))}
                                    </div>
                                </FilterGroup>

                                <FilterGroup title="Probabilidad de patente" hint="Según el puntaje del estudio de patentabilidad (Alta desde 70, Media de 50 a 69, Baja por debajo de 50).">
                                    <div className="flex flex-wrap gap-2">
                                        {PROBABILITIES.map((value) => (
                                            <Chip key={value} pressed={probabilities.includes(value)} onClick={() => toggleMulti('probabilidad', value)} count={probabilityCounts.get(value) ?? 0}>
                                                <LevelDots rank={priorityRank(value)} />{value}
                                            </Chip>
                                        ))}
                                    </div>
                                </FilterGroup>

                                <FilterGroup title="Protección sugerida" hint="Cómo se protegería el resultado.">
                                    <div className="flex flex-wrap gap-2">
                                        {allProtections.map((value) => (
                                            <Chip key={value} pressed={protections.includes(value)} onClick={() => toggleMulti('proteccion', value)} count={protectionCounts.get(value) ?? 0}>{value}</Chip>
                                        ))}
                                    </div>
                                </FilterGroup>

                                <FilterGroup title="Área" hint="Elige una o varias áreas técnicas.">
                                    <div>
                                        {allAreas.map((name) => {
                                            const checked = areas.includes(name);
                                            return (
                                                <label key={name} className={`flex items-center gap-2.5 min-h-[36px] px-2.5 py-1.5 rounded-lg text-sm cursor-pointer ${checked ? 'bg-sem-area-bg text-sem-area-fg font-bold' : 'text-gray-700 hover:bg-gray-100'}`}>
                                                    <input type="checkbox" checked={checked} onChange={() => toggleMulti('area', name)} className="w-[18px] h-[18px] m-0 flex-none cursor-pointer accent-institutional-blue focus-ring" />
                                                    <span>{name}</span>
                                                    <span className={`count-pill ml-auto ${checked ? '!bg-sem-area-line !text-sem-area-fg' : ''}`}>{areaCounts.get(name) ?? 0}</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </FilterGroup>
                                {FACET_KEYS.map((key) => (
                                    <FilterGroup key={key} title={FACETS[key].title} hint={FACETS[key].hint}>
                                        <div className="flex flex-wrap gap-2">
                                            {facetOptions[key].slice(0, key === 'sector' ? 8 : undefined).map(({ name, count }) => (
                                                <Chip key={name} pressed={facets[key].includes(name)} onClick={() => toggleMulti(key, name)} count={count}>{name}</Chip>
                                            ))}
                                        </div>
                                    </FilterGroup>
                                ))}
                            </aside>
                        </div>

                        <section aria-label="Resultados" ref={resultsRef} className="scroll-mt-24 min-w-0">
                            <div className="flex flex-wrap justify-between items-end gap-4 mb-2.5">
                                <h2 ref={headingRef} tabIndex={-1} aria-live="polite" className="text-[22px] font-extrabold leading-tight text-gray-900">
                                    {filtered.length} {one ? 'proyecto' : 'proyectos'}{' '}
                                    <span className="ml-1.5 text-[15px] font-medium text-sem-text-2">
                                        {activeCount > 0 ? `que ${one ? 'cumple' : 'cumplen'} tus filtros` : (one ? 'disponible' : 'disponibles')}
                                    </span>
                                </h2>
                                <label className="flex items-center gap-2.5 text-sm font-semibold text-gray-700">
                                    Ordenar por
                                    <select value={sort} onChange={(e) => setSingle('orden', e.target.value === DEFAULT_SORT ? '' : e.target.value)} className="field-select">
                                        {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                                    </select>
                                </label>
                            </div>

                            {activeCount > 0 && (
                                <div className="flex items-center gap-2 mb-4">
                                    <button type="button" onClick={clearAll} className="link-action focus-ring rounded">Limpiar filtros</button>
                                </div>
                            )}

                            {pageItems.length > 0 ? (
                                <div className="grid grid-cols-1 min-[1101px]:grid-cols-2 min-[1700px]:grid-cols-3 gap-5">
                                    {pageItems.map((item) => <PatentCard key={item.id} item={item} emoji={emojiOf(item)} label={labelOf(item, index)} />)}
                                </div>
                            ) : (
                                <div className="py-16 text-center border border-dashed border-sem-control-line rounded-2xl bg-white">
                                    <div className="text-5xl mb-4" aria-hidden="true">🔍</div>
                                    <h3 className="text-xl font-bold text-gray-800">No encontramos resultados</h3>
                                    <p className="text-sem-text-2">Intente con otros términos o quite algunos filtros.</p>
                                </div>
                            )}

                            {pages > 1 && (
                                <nav aria-label="Paginación" className="flex justify-center items-center flex-wrap gap-1.5 mt-7">
                                    <p className="w-full mb-1 text-center text-[13.5px] text-sem-text-2">Página {page} de {pages} · {PAGE_SIZE} proyectos por página</p>
                                    <button type="button" onClick={() => goToPage(page - 1)} disabled={page === 1} aria-label="Página anterior" className="page-btn focus-ring"><span aria-hidden="true">←</span> Anterior</button>
                                    {pageWindow(page, pages).map((n, i) => (n === '…'
                                        ? <span key={`gap-${i}`} className="h-10 px-2 grid place-items-center text-sem-text-2">…</span>
                                        : (
                                            <button key={n} type="button" onClick={() => goToPage(n)} aria-current={n === page ? 'page' : undefined} aria-label={n === page ? `Página ${n}, actual` : `Página ${n}`} className="page-btn focus-ring">{n}</button>
                                        )))}
                                    <button type="button" onClick={() => goToPage(page + 1)} disabled={page === pages} aria-label="Página siguiente" className="page-btn focus-ring">Siguiente <span aria-hidden="true">→</span></button>
                                </nav>
                            )}
                        </section>
                    </div>
                </>
            )}
        </div>
    );
};

export default Patentes;
