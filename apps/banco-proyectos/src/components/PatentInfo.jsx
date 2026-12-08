import {
    BadgeCheck, BookOpen, Clock, DollarSign, FlaskConical, Gauge, Handshake, Layers, Lightbulb, Microscope, Search,
    ShieldAlert, ShieldCheck, Sparkles, Target, Wallet, Cpu, Code, Target as Goal,
} from 'lucide-react';
import { field, safeHttpsUrl } from '../lib/patentes';
import PatentStudy from './PatentStudy';

// A fixed palette (literal class names so Tailwind keeps them): the same blue as the project bank plus the teal and
// the purple of «Dónde publicar» and «Eventos», and warm tones so the page is not flat.
const TONES = {
    blue: { tile: 'bg-blue-50 text-blue-700 border-blue-200', card: 'border-l-blue-500 bg-gradient-to-br from-blue-50/70 to-white', chip: 'bg-blue-100 text-blue-700' },
    teal: { tile: 'bg-teal-50 text-teal-700 border-teal-200', card: 'border-l-teal-500 bg-gradient-to-br from-teal-50/70 to-white', chip: 'bg-teal-100 text-teal-700' },
    purple: { tile: 'bg-purple-50 text-purple-700 border-purple-200', card: 'border-l-purple-500 bg-gradient-to-br from-purple-50/70 to-white', chip: 'bg-purple-100 text-purple-700' },
    amber: { tile: 'bg-amber-50 text-amber-700 border-amber-200', card: 'border-l-amber-500 bg-gradient-to-br from-amber-50/70 to-white', chip: 'bg-amber-100 text-amber-700' },
    rose: { tile: 'bg-rose-50 text-rose-700 border-rose-200', card: 'border-l-rose-500 bg-gradient-to-br from-rose-50/70 to-white', chip: 'bg-rose-100 text-rose-700' },
    green: { tile: 'bg-emerald-50 text-emerald-700 border-emerald-200', card: 'border-l-emerald-500 bg-gradient-to-br from-emerald-50/70 to-white', chip: 'bg-emerald-100 text-emerald-700' },
};

// Long-text sections: [title, help, icon, tone, spreadsheet columns, only for ideas?]
const SECTIONS = [
    ['💡 Hipótesis de novedad', 'Lo que habría que verificar antes de proteger.', Sparkles, 'amber', ['Hipótesis de novedad (por verificar)']],
    ['🛡️ Qué se podría proteger', 'El resultado concreto que sería protegible.', ShieldCheck, 'blue', ['Qué se podría proteger']],
    ['🔬 Experimento y métrica', 'Cómo se comprobaría y con qué medida.', Microscope, 'purple', ['Experimento y métrica']],
    ['⚙️ Tecnologías clave', 'Las técnicas y herramientas centrales.', Cpu, 'teal', ['Tecnologías clave']],
    ['🧪 Línea de investigación', 'La pregunta de investigación que lo origina.', FlaskConical, 'purple', ['Línea de investigación']],
    ['🎯 Objetivos', 'Qué busca lograr.', Goal, 'blue', ['Objetivos'], 'idea'],
    ['🔌 Hardware', 'Componentes físicos.', Cpu, 'teal', ['Hardware'], 'idea'],
    ['💻 Software', 'Herramientas y plataformas.', Code, 'purple', ['Software'], 'idea'],
    ['🧠 Habilidades', 'Lo que el equipo necesita dominar.', BadgeCheck, 'green', ['Habilidades']],
    ['🧰 Recursos necesarios', 'Lo que hace falta para empezar.', Wallet, 'amber', ['Recursos necesarios']],
    ['⚠️ Riesgo principal', 'Lo que más podría fallar.', ShieldAlert, 'rose', ['Riesgo principal']],
    ['💰 Financiación posible', 'Fuentes de recursos identificadas.', DollarSign, 'green', ['Financiación posible']],
    ['🤝 Aliados', 'Quiénes podrían validarlo o apoyarlo.', Handshake, 'teal', ['Aliados / validadores', 'Aliados']],
    ['🔎 Palabras clave para buscar anterioridades', 'Para revisar si ya existe algo igual.', Search, 'blue', ['Palabras clave para búsqueda de anterioridades', 'Palabras clave de búsqueda']],
    ['📚 Qué publicar después de presentar', 'Publicaciones posibles tras radicar la solicitud.', BookOpen, 'purple', ['Qué publicar después de presentar', 'Publicar después de radicar']],
];

const patentStats = (item) => {
    const trl = field(item, 'TRL') || (field(item, 'TRL inicial') && `${field(item, 'TRL inicial')} → ${field(item, 'TRL objetivo')}`);
    return [
        ['Probabilidad', item.probabilidad && `${item.probabilidad} de ser patentable`, ShieldCheck, 'green', 'Probabilidad de patente, según el puntaje del estudio de patentabilidad MEPAT-U'],
        ['Puntaje', field(item, 'Puntaje'), Gauge, 'blue', 'Puntaje de priorización (0-100)'],
        ['Potencial', field(item, 'Potencial (1-5)') && `${field(item, 'Potencial (1-5)')} de 5`, Lightbulb, 'amber', 'Potencial de protección (1-5)'],
        ['Afinidad', field(item, 'Afinidad (1-5)') && `${field(item, 'Afinidad (1-5)')} de 5`, Target, 'teal', 'Afinidad con el laboratorio (1-5)'],
        ['Viabilidad', field(item, 'Viabilidad (1-5)') && `${field(item, 'Viabilidad (1-5)')} de 5`, BadgeCheck, 'green', 'Viabilidad técnica (1-5)'],
        ['TRL', trl, Layers, 'purple', 'Nivel de madurez tecnológica: inicial → objetivo'],
        ['Duración', field(item, 'Duración (meses)') && `${field(item, 'Duración (meses)')} meses`, Clock, 'blue', 'Duración estimada'],
        ['Presupuesto', field(item, 'Presupuesto'), DollarSign, 'amber', 'Presupuesto estimado'],
        ['Riesgo', field(item, 'Riesgo'), ShieldAlert, 'rose', 'Nivel de riesgo'],
    ].filter(([, value]) => value);
};

export const StatTiles = ({ item }) => (
    <ul aria-label="Datos de patente" className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {patentStats(item).map(([label, value, Icon, tone, tip]) => (
            <li key={label} data-tip={tip} className="flex flex-col lg:flex-row items-start gap-3 p-4 rounded-2xl border border-gray-200 bg-white shadow-sm">
                <span className={`grid h-10 w-10 flex-none place-items-center rounded-xl border ${TONES[tone].tile}`} aria-hidden="true"><Icon size={20} /></span>
                <div className="min-w-0">
                    <span data-metric-label className="block text-[13px] font-semibold text-sem-text-2">{label}</span>
                    <span data-metric-value className="block text-[15px] font-bold leading-snug text-gray-900">{value}</span>
                </div>
            </li>
        ))}
    </ul>
);

// Result of the prior-art screening (Google Patents): how many patents share the project's exact key phrases and the closest ones.
const PriorArt = ({ info }) => (
    <section aria-labelledby="pat-prior" className={`rounded-2xl border border-gray-200 border-l-4 ${TONES.teal.card} shadow-sm p-5 min-w-0`}>
        <h2 id="pat-prior" className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <span className={`grid h-8 w-8 flex-none place-items-center rounded-lg ${TONES.teal.chip}`} aria-hidden="true"><Search size={18} /></span>
            🔎 Búsqueda de anterioridades
        </h2>
        <p className="mt-1 text-[13.5px] text-sem-text-2">Revisión previa en Google Patents; no reemplaza un estudio de patentabilidad.</p>
        <p className="mt-3 text-[15px] text-gray-800">
            {info.exactas > 0
                ? <>Hay <strong>{info.exactas.toLocaleString('es-CO')}</strong> patentes que usan literalmente las frases clave del proyecto.</>
                : <>Ninguna patente usa literalmente las frases clave del proyecto.</>}
            {' '}Documentos relacionados en la búsqueda: <strong>{(info.resultados ?? 0).toLocaleString('es-CO')}</strong>.
        </p>
        {info.cercanas?.length > 0 && (
            <>
                <h3 className="mt-3 text-sm font-bold text-gray-900">Las patentes más cercanas</h3>
                <ul className="mt-1.5 space-y-2 text-sm text-gray-700">
                    {info.cercanas.map((c) => (
                        <li key={c.numero ?? `${c.titulo}-${c.fecha}`} className="rounded-xl border border-teal-100 bg-white/70 px-3 py-2 [overflow-wrap:anywhere]">
                            <span className="block font-semibold text-gray-900">{c.titulo}</span>
                            <span className="block text-[13px] text-sem-text-2">
                                {[c.titular, c.fecha && String(c.fecha).slice(0, 4)].filter(Boolean).join(' · ')}
                            </span>
                            {safeHttpsUrl(c.url) && (
                                <a href={c.url} target="_blank" rel="noopener noreferrer" className="link-action focus-ring mt-0.5 inline-flex items-center gap-1 rounded text-[13px]">
                                    {c.numero ?? 'Ver patente'}<span className="sr-only"> (abre Google Patents en otra pestaña)</span> ↗
                                </a>
                            )}
                        </li>
                    ))}
                </ul>
            </>
        )}
        {safeHttpsUrl(info.busqueda) && (
            <p className="mt-3 text-[13.5px]">
                <a href={info.busqueda} target="_blank" rel="noopener noreferrer" className="link-action focus-ring rounded">
                    Ver la búsqueda completa en Google Patents<span className="sr-only"> (abre en otra pestaña)</span> ↗
                </a>
            </p>
        )}
    </section>
);

// The patent-specific sections. For a line (whose project page already has hardware, software and objectives) those three are left out.
export const PatentSections = ({ item }) => {
    const sections = SECTIONS
        .filter(([, , , , , only]) => !only || item.source === only)
        .map(([title, help, Icon, tone, keys], key) => ({ title, help, Icon, tone, text: field(item, ...keys), key }))
        .filter((s) => s.text);
    return (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-5">
            {item.anterioridades && <PriorArt info={item.anterioridades} />}
            {sections.map(({ title, help, Icon, tone, text, key }) => (
                <section key={key} aria-labelledby={`pat-${key}`} className={`rounded-2xl border border-gray-200 border-l-4 ${TONES[tone].card} shadow-sm p-5 min-w-0`}>
                    <div className="mb-3">
                        <h2 id={`pat-${key}`} className="text-lg font-bold text-gray-900 flex items-center gap-2">
                            <span className={`grid h-8 w-8 flex-none place-items-center rounded-lg ${TONES[tone].chip}`} aria-hidden="true"><Icon size={18} /></span>
                            {title}
                        </h2>
                        <p className="mt-1 text-[13.5px] text-sem-text-2">{help}</p>
                    </div>
                    <p className="text-[15px] text-gray-800 leading-relaxed whitespace-pre-line break-words">{text}</p>
                </section>
            ))}
        </div>
        <PatentStudy study={item.estudio} probability={item.probabilidad} />
        </>
    );
};
