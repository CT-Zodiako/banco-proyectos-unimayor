import { useCallback, useEffect, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { bankLoader } from '../lib/auth';
import { BANKS } from '../lib/banks';

const SOURCES = { idea: 'Idea del laboratorio', linea: 'Línea de investigación de un proyecto' };
const normalize = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function IdeaCard({ idea }) {
    return (
        <article className="bg-white border border-gray-200 rounded-2xl p-5 space-y-2">
            <p className="text-sm text-gray-600">{idea.id} · {SOURCES[idea.source] ?? idea.source}{idea.area ? ` · ${idea.area}` : ''}</p>
            <h3 className="text-lg font-bold text-gray-900">{idea.titulo}</h3>
            {idea.proteccion && <p className="text-sm text-gray-800">Protección: {idea.proteccion}</p>}
            <details>
                <summary className="cursor-pointer link-action focus-ring rounded">Ver detalle</summary>
                <dl className="mt-3 space-y-2">
                    {Object.entries(idea.data ?? {}).map(([key, value]) => (
                        <div key={key}>
                            <dt className="text-sm font-semibold text-gray-700">{key}</dt>
                            <dd className="text-gray-900 whitespace-pre-line">{String(value)}</dd>
                        </div>
                    ))}
                </dl>
            </details>
        </article>
    );
}

// «Proyectos de patentes»: the patent bank (ideas and research lines). It is read from Firestore only after sign-in
// (the route is wrapped in RequireInstitutional and the rules enforce the same).
const Patentes = () => {
    useDocumentTitle(BANKS.patentes.label);
    const [items, setItems] = useState(null);
    const [error, setError] = useState(false);
    const [query, setQuery] = useState('');
    const [source, setSource] = useState('');

    const load = useCallback(() => {
        setError(false);
        bankLoader.load('patentes').then(setItems, () => setError(true));
    }, []);
    useEffect(() => { load(); }, [load]);

    const shown = useMemo(() => {
        const q = normalize(query);
        return (items ?? []).filter((i) => (!source || i.source === source)
            && (!q || normalize(`${i.id} ${i.titulo} ${i.area} ${i.familia}`).includes(q)));
    }, [items, query, source]);

    return (
        <div className="space-y-6">
            <PageHeader hue="projects" icon={<Lock size={22} />} eyebrow="Acceso restringido" title={BANKS.patentes.label} hideSaved>
                Ideas y líneas de investigación con potencial de patente, solo para la comunidad con correo institucional.
            </PageHeader>
            <div className="flex flex-wrap gap-4">
                <div>
                    <label htmlFor="patentes-q" className="block text-sm font-semibold text-gray-800">Buscar en los proyectos de patentes</label>
                    <input id="patentes-q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 w-72 focus-ring" />
                </div>
                <div>
                    <label htmlFor="patentes-source" className="block text-sm font-semibold text-gray-800">Tipo</label>
                    <select id="patentes-source" value={source} onChange={(e) => setSource(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 focus-ring">
                        <option value="">Todos</option>
                        {Object.entries(SOURCES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </div>
            </div>
            {error && (
                <div role="alert" className="text-gray-900 space-y-2">
                    <p>No se pudieron cargar los proyectos de patentes. Intenta de nuevo.</p>
                    <button type="button" onClick={load} className="btn btn-secondary focus-ring">Reintentar</button>
                </div>
            )}
            {items && <p aria-live="polite" className="text-sm text-gray-700">{shown.length} de {items.length} proyectos</p>}
            <div className="grid gap-4">{shown.map((idea) => <IdeaCard key={idea.id} idea={idea} />)}</div>
        </div>
    );
};

export default Patentes;
