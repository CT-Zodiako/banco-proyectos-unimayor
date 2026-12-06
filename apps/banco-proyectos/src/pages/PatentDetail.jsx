import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, Layers, ShieldCheck } from 'lucide-react';
import { PatentSections, StatTiles } from '../components/PatentInfo';
import ProjectTechGrid from '../components/ProjectTechGrid';
import PageSkeleton from '../components/PageSkeleton';
import { LoadError } from '../components/proyecto-panel/PanelParts';
import { LevelDots } from '../components/ProjectCard';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useProjectsIndex } from '../hooks/useProjects';
import { bankLoader } from '../lib/auth';
import { SOURCES, buildEmojiResolver, field, priorityRank } from '../lib/patentes';
import ProjectDetail from './ProjectDetail';

// /patente/:id. A research line is a project of the project bank: it shows that project's page (tables, steps,
// objectives, opportunities) plus its patent data. An idea of the laboratory has no project, so it gets its own page
// with the same look, including its hardware and software tables, steps and objectives (`item.contenido`).
const IdeaDetail = ({ item }) => {
    const { projects } = useProjectsIndex();
    const emoji = useMemo(() => buildEmojiResolver(projects)(item), [projects, item]);
    const probability = item.probabilidad;
    const problem = field(item, 'Problema');
    useDocumentTitle(item.titulo);
    return (
        <div className="pt-0 px-4 max-w-5xl mx-auto space-y-8 pb-20">
            <div>
                <Link to="/patentes" className="btn btn-tertiary btn-lg -ml-2 !text-gray-700 hover:!text-institutional-blue">
                    <ChevronLeft size={20} aria-hidden="true" />
                    Volver a la lista
                </Link>
            </div>
            <div className="space-y-4">
                <header className="space-y-3">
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
                        <span className="badge badge-tone">{SOURCES[item.source]}</span>
                    </div>
                    <h1 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight break-words">
                        <span aria-hidden="true">{emoji} </span>Idea {item.id}: {item.titulo}
                    </h1>
                </header>
                {problem && (
                    <div className="space-y-2 pt-2">
                        <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest flex items-center gap-2">
                            <span className="block w-1 h-4 bg-institutional-blue rounded-full" aria-hidden="true"></span>
                            Problema
                        </h2>
                        <p className="text-lg text-gray-700 leading-relaxed whitespace-pre-line">{problem}</p>
                    </div>
                )}
            </div>
            <StatTiles item={item} />
            <section aria-labelledby="sec-patente" className="space-y-5 rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50/60 via-white to-purple-50/40 p-5 md:p-6">
                <h2 id="sec-patente" className="text-xl font-extrabold text-gray-900 flex items-center gap-2">🔐 Potencial de patente</h2>
                <PatentSections item={item} />
            </section>
            {item.contenido?.habilidades?.length > 0 && (
                <section aria-labelledby="sec-habilidades" className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5">
                    <h2 id="sec-habilidades" className="text-lg font-bold text-gray-900">🧠 Habilidades</h2>
                    <p className="mt-1 text-[13.5px] text-sem-text-2">Lo que el equipo necesita dominar.</p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                        {item.contenido.habilidades.map((skill) => <li key={skill} className="badge badge-tone">{skill}</li>)}
                    </ul>
                </section>
            )}
            {item.contenido && (
                <ProjectTechGrid project={{ hardware: [], software: [], referencias: [], aplicaciones: [], ...item.contenido }} />
            )}
        </div>
    );
};

const PatentDetail = () => {
    const { id } = useParams();
    const [items, setItems] = useState(null);
    const [error, setError] = useState(false);
    const load = useCallback(() => {
        setError(false);
        bankLoader.load('patentes').then(setItems, () => setError(true));
    }, []);
    useEffect(() => { load(); }, [load]);

    const item = items?.find((p) => p.id === id);
    useDocumentTitle(items && !item ? 'Proyecto no encontrado' : '');

    if (error) return <div className="pb-8 pt-0"><LoadError what="el proyecto" onRetry={load} /></div>;
    if (!items) return <PageSkeleton what="el proyecto" />;
    if (!item) {
        return (
            <div className="py-20 text-center">
                <h1 className="text-2xl font-bold">Proyecto no encontrado</h1>
                <Link to="/patentes" className="btn btn-secondary mt-4">Volver a la lista</Link>
            </div>
        );
    }
    return item.source === 'linea' ? <ProjectDetail patent={item} /> : <IdeaDetail item={item} />;
};

export default PatentDetail;
