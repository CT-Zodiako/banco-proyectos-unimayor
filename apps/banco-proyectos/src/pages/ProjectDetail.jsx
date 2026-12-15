import { useParams, Link, useNavigate } from 'react-router-dom';
import {
    ChevronLeft, Clock, DollarSign, Cpu, Layers, Briefcase,
    BookOpen, CalendarDays, Code, Scale
} from 'lucide-react';
import { PatentSections, StatTiles } from '../components/PatentInfo';
import ProjectTechGrid from '../components/ProjectTechGrid';
import ArticlesCard from '../components/ArticlesCard';
import OpportunityCards from '../components/proyecto-panel/OpportunityCards';
import PageSkeleton from '../components/PageSkeleton';
import { DialogLoader } from '../components/RouteLoader';
import { lazyRoute } from '../lib/lazyRoute';
import { LoadError } from '../components/proyecto-panel/PanelParts';
import { LevelDots } from '../components/ProjectCard';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { useProjects } from '../hooks/useProjects';
import useProjectPanel from '../hooks/useProjectPanel';
import { projectTitle } from '../lib/page-title';
import { isNewProject, levelRank } from '../lib/catalog';
import { wherePublishUrl, eventsForProjectUrl, savedCatalogUrl } from '../lib/links';
import { FULL_MESSAGE, MAX_COMPARE, loadSelection, saveSelection, withCompareParam } from '../lib/compare-projects';

// The slide-over (and the events and journals tabs inside it) downloads the first time a panel opens.
const ProjectSlideOver = lazyRoute(() => import('../components/proyecto-panel/ProjectSlideOver'));

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// `patent` (optional): the patent-bank item of this project; it adds its patent data and goes back to /patentes.
const ProjectDetail = ({ patent = null }) => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { projects, loading, error, retry } = useProjects();
    const panel = useProjectPanel();

    const project = projects?.find(p => p.id === id);
    useDocumentTitle(project ? projectTitle(project.titulo) : !loading && !error ? 'Proyecto no encontrado' : '');

    if (error) return <div className="pb-8 pt-0"><LoadError what="el proyecto" onRetry={retry} /></div>;
    if (loading) return <PageSkeleton what="el proyecto" />;

    if (!project) {
        return (
            <div className="py-20 text-center">
                <h1 className="text-2xl font-bold">Proyecto no encontrado</h1>
                <Link to={savedCatalogUrl()} className="btn btn-secondary mt-4">Volver al catálogo</Link>
            </div>
        );
    }

    // «Comparar con otros»: adds this project to the comparison selection (kept in the session) and opens the catalog on the
    // view the visitor came from, where the tray shows the selection. With 3 other projects already chosen it is disabled.
    const selection = loadSelection();
    const compareFull = selection.length >= MAX_COMPARE && !selection.includes(project.id);
    const compareWithOthers = () => {
        const next = selection.includes(project.id) ? selection : [...selection, project.id];
        saveSelection(next);
        navigate(withCompareParam(savedCatalogUrl(), next));
    };

    const rank = levelRank(project.nivel);
    const hardware = project.hardware.length;
    const software = project.software.length;
    const stats = [
        { label: 'Hardware', value: plural(hardware, 'componente', 'componentes'), icon: Cpu, tip: `Hardware: ${plural(hardware, 'componente físico', 'componentes físicos')} (placas, sensores, actuadores)` },
        { label: 'Software', value: plural(software, 'herramienta', 'herramientas'), icon: Code, tip: `Software: ${plural(software, 'herramienta', 'herramientas')} (lenguajes, plataformas, librerías)` },
        { label: 'Duración', value: project.duracion, icon: Clock, tip: `Duración estimada: ${project.duracion}` },
        { label: 'Presupuesto', value: project.presupuesto, icon: DollarSign, tip: `Presupuesto estimado: ${project.presupuesto}` },
    ];

    return (
        <div className="pt-0 px-4 max-w-5xl mx-auto space-y-8 pb-20">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link to={patent ? '/patentes' : savedCatalogUrl()} className="btn btn-tertiary btn-lg -ml-2 !text-gray-700 hover:!text-institutional-blue">
                    <ChevronLeft size={20} aria-hidden="true" />
                    Volver a la lista
                </Link>

                <div className="flex flex-wrap gap-2">
                    <Link
                        to={eventsForProjectUrl(project.id)}
                        className="btn btn-events btn-lg !whitespace-normal text-center"
                        data-tip="Congresos y convocatorias afines a este proyecto"
                    >
                        <span className="type-ico" aria-hidden="true"><CalendarDays size={16} /></span>
                        ¿A qué eventos ir?
                    </Link>
                    <Link
                        to={wherePublishUrl(project.id)}
                        className="btn btn-journals btn-lg !whitespace-normal text-center"
                        data-tip="Revistas donde podrías publicar este proyecto"
                    >
                        <span className="type-ico" aria-hidden="true"><BookOpen size={16} /></span>
                        ¿Dónde publicar este proyecto?
                    </Link>
                    {!patent && <span className="inline-flex" data-tip={compareFull ? FULL_MESSAGE : 'Elige otros proyectos y ponlos lado a lado'}>
                        <button
                            type="button"
                            onClick={compareWithOthers}
                            disabled={compareFull}
                            aria-describedby={compareFull ? 'compare-full-note' : undefined}
                            className="btn btn-secondary btn-lg !whitespace-normal text-center"
                        >
                            <Scale size={18} aria-hidden="true" />
                            Comparar con otros
                        </button>
                    </span>}
                    {compareFull && !patent && <p id="compare-full-note" className="sr-only">{FULL_MESSAGE}</p>}
                </div>
            </div>

            <div className="space-y-4">
                <header className="space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="badge badge-area" data-tip="Área: la línea técnica del proyecto">
                            <Layers size={15} aria-hidden="true" className="flex-none" />
                            <span className="sr-only">Área: </span>{project.area}
                        </span>
                        {isNewProject(project) && (
                            <span className="badge badge-new" data-tip="Nuevo: proyecto incorporado este semestre">Nuevo</span>
                        )}
                        <span className="badge badge-sector" data-tip="Sector: dónde se aplica">
                            <Briefcase size={15} aria-hidden="true" className="flex-none" />
                            <span className="sr-only">Sector: </span>{project.sector}
                        </span>
                        <span className="badge badge-level" data-tip={`Nivel ${rank} de 3: ${project.nivel}`}>
                            <LevelDots rank={rank} />
                            <span className="sr-only">Nivel {rank} de 3: </span>{project.nivel}
                        </span>
                    </div>
                    <h1 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight break-words">
                        {project.titulo}
                    </h1>
                </header>
                <div className="space-y-6 pt-2">
                    {project.descripcion.split(/\n\n|\n/).map((paragraph, idx) => {
                        const trimmed = paragraph.trim();
                        if (!trimmed) return null;

                        const isProblem = trimmed.toLowerCase().startsWith('problema:');
                        const isDesc = trimmed.toLowerCase().startsWith('descripción:') || trimmed.toLowerCase().startsWith('descripcion:');

                        if (isProblem || isDesc) {
                            const label = isProblem ? 'Problema' : 'Descripción';
                            const text = trimmed.replace(/^(problema|descripción|descripcion):\s*/i, '').trim();
                            return (
                                <div key={idx} className="space-y-2">
                                    <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest flex items-center gap-2">
                                        <span className="block w-1 h-4 bg-institutional-blue rounded-full" aria-hidden="true"></span>
                                        {label}
                                    </h2>
                                    <p className="text-lg text-gray-700 leading-relaxed">
                                        {text}
                                    </p>
                                </div>
                            );
                        }

                        return (
                            <p key={idx} className="text-lg text-gray-700 leading-relaxed">
                                {trimmed}
                            </p>
                        );
                    })}
                </div>
            </div>

            {/* Key figures: same words as the legend of the catalog cards */}
            <ul aria-label="Datos del proyecto" className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {stats.map(({ label, value, icon: Icon, tip }) => (
                    <li key={label} data-tip={tip} className="flex flex-col lg:flex-row items-start gap-3 p-4 rounded-2xl border border-gray-200 bg-white shadow-sm">
                        <span className="grid h-10 w-10 flex-none place-items-center rounded-xl border border-gray-200 bg-sem-sector-bg text-sem-sector-fg" aria-hidden="true">
                            <Icon size={20} />
                        </span>
                        <div className="min-w-0">
                            <span data-metric-label className="block text-[13px] font-semibold text-sem-text-2">{label}</span>
                            <span data-metric-value className="block text-[15px] font-bold leading-snug text-gray-900">{value}</span>
                        </div>
                    </li>
                ))}
            </ul>

            <OpportunityCards projectId={project.id} openTab={panel.tab} onOpen={panel.open} />
            <ArticlesCard articles={project.articulos} />

            {patent && (
                <section aria-labelledby="sec-patente" className="space-y-5 rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50/60 via-white to-purple-50/40 p-5 md:p-6">
                    <div>
                        <h2 id="sec-patente" className="text-xl font-extrabold text-gray-900 flex items-center gap-2">🔐 Potencial de patente</h2>
                        <p className="mt-1 text-[13.5px] text-sem-text-2">Protección sugerida: <b className="text-gray-900">{patent.proteccion}</b>. Información reservada para la comunidad institucional.</p>
                    </div>
                    <StatTiles item={patent} />
                    <PatentSections item={patent} />
                </section>
            )}

            <ProjectTechGrid project={project} />

            {panel.tab && (
                <DialogLoader what="el panel" onClose={panel.close}>
                    <ProjectSlideOver
                        project={project}
                        tab={panel.tab}
                        mode={panel.mode}
                        expanded={panel.expanded}
                        onExpandedChange={panel.setExpanded}
                        onSelectTab={panel.select}
                        onClose={panel.close}
                    />
                </DialogLoader>
            )}
        </div>
    );
};

export default ProjectDetail;
