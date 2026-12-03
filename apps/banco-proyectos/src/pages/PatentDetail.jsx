import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
    BadgeCheck, ChevronLeft, Clock, DollarSign, FlaskConical, Gauge, Handshake, Layers, Lightbulb, Search, ShieldAlert,
    ShieldCheck, Target, Wallet, BookOpen, CalendarDays, Microscope, Cpu, Code, Sparkles,
} from 'lucide-react';
import PageSkeleton from '../components/PageSkeleton';
import { LoadError } from '../components/proyecto-panel/PanelParts';
import { LevelDots } from '../components/ProjectCard';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { bankLoader } from '../lib/auth';
import { eventsForProjectUrl, wherePublishUrl } from '../lib/links';
import { SOURCES, field, priorityRank } from '../lib/patentes';

// Long-text sections, in reading order: [title, help, icon, spreadsheet columns that may hold it].
const SECTIONS = [
    ['Hipótesis de novedad', 'Lo que habría que verificar antes de proteger.', Sparkles, ['Hipótesis de novedad (por verificar)']],
    ['Qué se podría proteger', 'El resultado concreto que sería protegible.', ShieldCheck, ['Qué se podría proteger']],
    ['Experimento y métrica', 'Cómo se comprobaría y con qué medida.', Microscope, ['Experimento y métrica']],
    ['Tecnologías clave', 'Las técnicas y herramientas centrales.', Cpu, ['Tecnologías clave']],
    ['Línea de investigación', 'La pregunta de investigación que lo origina.', FlaskConical, ['Línea de investigación']],
    ['Objetivos', 'Qué busca lograr.', Target, ['Objetivos']],
    ['Hardware', 'Componentes físicos.', Cpu, ['Hardware']],
    ['Software', 'Herramientas y plataformas.', Code, ['Software']],
    ['Habilidades', 'Lo que el equipo necesita dominar.', BadgeCheck, ['Habilidades']],
    ['Recursos necesarios', 'Lo que hace falta para empezar.', Wallet, ['Recursos necesarios']],
    ['Riesgo principal', 'Lo que más podría fallar.', ShieldAlert, ['Riesgo principal']],
    ['Financiación posible', 'Fuentes de recursos identificadas.', DollarSign, ['Financiación posible']],
    ['Aliados', 'Quiénes podrían validarlo o apoyarlo.', Handshake, ['Aliados / validadores', 'Aliados']],
    ['Palabras clave para buscar anterioridades', 'Para revisar si ya existe algo igual.', Search, ['Palabras clave para búsqueda de anterioridades', 'Palabras clave de búsqueda']],
    ['Qué publicar después de presentar', 'Publicaciones posibles tras radicar la solicitud.', BookOpen, ['Qué publicar después de presentar', 'Publicar después de radicar']],
];

// Same tints as the project page: hardware like «Dónde publicar» (teal), software like «Eventos» (purple).
const TONES = { Hardware: 'tech-table tn-journals', Software: 'tech-table tn-events' };

const SectionHeading = ({ id, Icon, title, help }) => (
    <div className="mb-3">
        <h2 id={id} className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Icon size={20} className="text-gray-700 flex-none" aria-hidden="true" />
            {title}
        </h2>
        <p className="mt-1 text-[13.5px] text-sem-text-2">{help}</p>
    </div>
);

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
    useDocumentTitle(item ? item.titulo : items ? 'Proyecto no encontrado' : '');

    if (error) return <div className="py-8"><LoadError what="el proyecto" onRetry={load} /></div>;
    if (!items) return <PageSkeleton what="el proyecto" />;
    if (!item) {
        return (
            <div className="py-20 text-center">
                <h1 className="text-2xl font-bold">Proyecto no encontrado</h1>
                <Link to="/patentes" className="btn btn-secondary mt-4">Volver a la lista</Link>
            </div>
        );
    }

    const priority = field(item, 'Prioridad');
    const trl = field(item, 'TRL', 'TRL inicial') && (field(item, 'TRL') || `${field(item, 'TRL inicial')} → ${field(item, 'TRL objetivo')}`);
    const stats = [
        ['Puntaje', field(item, 'Puntaje'), Gauge, 'Puntaje de priorización (0-100)'],
        ['Potencial', field(item, 'Potencial (1-5)') && `${field(item, 'Potencial (1-5)')} de 5`, Lightbulb, 'Potencial de protección (1-5)'],
        ['Afinidad', field(item, 'Afinidad (1-5)') && `${field(item, 'Afinidad (1-5)')} de 5`, Target, 'Afinidad con el laboratorio (1-5)'],
        ['Viabilidad', field(item, 'Viabilidad (1-5)') && `${field(item, 'Viabilidad (1-5)')} de 5`, BadgeCheck, 'Viabilidad técnica (1-5)'],
        ['TRL', trl, Layers, 'Nivel de madurez tecnológica: inicial → objetivo'],
        ['Duración', field(item, 'Duración (meses)') && `${field(item, 'Duración (meses)')} meses`, Clock, 'Duración estimada'],
        ['Presupuesto', field(item, 'Presupuesto'), DollarSign, 'Presupuesto estimado'],
        ['Riesgo', field(item, 'Riesgo'), ShieldAlert, 'Nivel de riesgo'],
    ].filter(([, value]) => value);
    const problem = field(item, 'Problema', 'Problema científico');
    const sections = SECTIONS.map(([title, help, Icon, keys], i) => ({ title, help, Icon, text: field(item, ...keys), key: i, tone: TONES[title] })).filter((s) => s.text);

    return (
        <div className="py-8 px-4 max-w-5xl mx-auto space-y-8 pb-20">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link to="/patentes" className="btn btn-tertiary btn-lg -ml-2 !text-gray-700 hover:!text-institutional-blue">
                    <ChevronLeft size={20} aria-hidden="true" />
                    Volver a la lista
                </Link>
                {item.source === 'linea' && (
                    <div className="flex flex-wrap gap-2">
                        <Link to={eventsForProjectUrl(item.id)} className="btn btn-events btn-lg !whitespace-normal text-center" data-tip="Congresos y convocatorias afines a este proyecto">
                            <span className="type-ico" aria-hidden="true"><CalendarDays size={16} /></span>
                            ¿A qué eventos ir?
                        </Link>
                        <Link to={wherePublishUrl(item.id)} className="btn btn-journals btn-lg !whitespace-normal text-center" data-tip="Revistas donde podrías publicar este proyecto">
                            <span className="type-ico" aria-hidden="true"><BookOpen size={16} /></span>
                            ¿Dónde publicar este proyecto?
                        </Link>
                    </div>
                )}
            </div>

            <div className="space-y-4">
                <header className="space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="badge badge-tone">{item.id} · {SOURCES[item.source] ?? item.source}</span>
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
                        {priority && (
                            <span className="badge badge-level" data-tip={`Prioridad ${priority.toLowerCase()}`}>
                                <LevelDots rank={priorityRank(priority)} />
                                <span className="sr-only">Prioridad: </span>{priority}
                            </span>
                        )}
                    </div>
                    <h1 className="text-3xl md:text-4xl font-black text-gray-900 leading-tight break-words">{item.titulo}</h1>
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

            <ul aria-label="Datos del proyecto" className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {stats.map(([label, value, Icon, tip]) => (
                    <li key={label} data-tip={tip} className="flex flex-col lg:flex-row items-start gap-3 p-4 rounded-2xl border border-gray-200 bg-white shadow-sm">
                        <span className="grid h-10 w-10 flex-none place-items-center rounded-xl border border-gray-200 bg-sem-sector-bg text-sem-sector-fg" aria-hidden="true"><Icon size={20} /></span>
                        <div className="min-w-0">
                            <span data-metric-label className="block text-[13px] font-semibold text-sem-text-2">{label}</span>
                            <span data-metric-value className="block text-[15px] font-bold leading-snug text-gray-900">{value}</span>
                        </div>
                    </li>
                ))}
            </ul>

            {item.source === 'linea' && (
                <div role="group" aria-label="Oportunidades para este proyecto" className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                        ['tn-journals', 'btn btn-journals', 'Dónde publicar', BookOpen, 'Revistas de acceso abierto sin cobro a autores, ordenadas por su afinidad con este proyecto. Datos de DOAJ y SCImago.', 'Ver las revistas', wherePublishUrl(item.id)],
                        ['tn-events', 'btn btn-events', 'A qué eventos ir', CalendarDays, 'Congresos con convocatoria para presentar el proyecto y eventos para asistir, ordenados por afinidad.', 'Ver los eventos', eventsForProjectUrl(item.id)],
                    ].map(([tone, button, title, Icon, text, open, to]) => (
                        <section key={title} aria-label={title} className={`${tone} hue-card bg-white border border-gray-100 rounded-2xl shadow-sm px-5 py-[18px] grid gap-2.5 content-start`}>
                            <h2 className="m-0 flex items-center gap-2.5 text-[17px] font-bold text-gray-900">
                                <span className="type-chip grid h-9 w-9 flex-none place-items-center rounded-full" aria-hidden="true"><Icon size={18} /></span>
                                {title}
                            </h2>
                            <p className="m-0 text-sm text-gray-700">{text}</p>
                            <div><Link to={to} className={button}><span className="type-ico" aria-hidden="true"><Icon size={14} /></span>{open}</Link></div>
                        </section>
                    ))}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-5 pt-8 border-t border-gray-200">
                {sections.map(({ title, help, Icon, text, key, tone }) => (
                    <section key={key} aria-labelledby={`sec-${key}`} className={`rounded-2xl border ${tone ?? 'border-gray-200 bg-white'} shadow-sm p-5 min-w-0`}>
                        <SectionHeading id={`sec-${key}`} Icon={Icon} title={title} help={help} />
                        <p className="text-[15px] text-gray-800 leading-relaxed whitespace-pre-line break-words">{text}</p>
                    </section>
                ))}
            </div>
        </div>
    );
};

export default PatentDetail;
