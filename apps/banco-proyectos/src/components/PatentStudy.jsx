import { safeHttpsUrl } from '../lib/patentes';

// «Estudio de patentabilidad» (method MEPAT-U, see the Word document and the skill busqueda-patentabilidad): the result of the
// preliminary study of one project. `study` is the object stored with the patent-bank item (private, Firestore).
const CRITERIA = [
    ['N', 'Novedad', 35],
    ['I', 'Nivel inventivo', 30],
    ['A', 'Aplicación industrial', 10],
    ['D', 'Diferenciación', 15],
    ['M', 'Madurez técnica', 10],
];
const CODE_STYLE = {
    X: 'bg-rose-100 text-rose-800 border-rose-200',
    Y: 'bg-amber-100 text-amber-800 border-amber-200',
    A: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};
const CODE_HELP = { X: 'X: por sí solo afecta la novedad', Y: 'Y: puede afectar el nivel inventivo combinado', A: 'A: estado general de la técnica' };
const STATE_STYLE = {
    divulga: 'bg-rose-100 text-rose-800',
    parcial: 'bg-amber-100 text-amber-800',
    no_divulga: 'bg-emerald-100 text-emerald-800',
};
const STATE_LABEL = { divulga: 'Divulga', parcial: 'Parcial', no_divulga: 'No divulga' };
const EXCLUSION = {
    pasa: ['Pasa', 'bg-emerald-100 text-emerald-800'],
    pasa_con_redaccion: ['Pasa con redacción cuidadosa', 'bg-amber-100 text-amber-800'],
    no_pasa: ['No pasa', 'bg-rose-100 text-rose-800'],
};
const BAR = ['bg-rose-400', 'bg-amber-400', 'bg-teal-400', 'bg-emerald-500'];

const Block = ({ title, children, open = false }) => (
    <details open={open} className="group rounded-2xl border border-gray-200 bg-white shadow-sm">
        <summary className="cursor-pointer list-none px-4 py-3 text-[15px] font-bold text-gray-900 marker:hidden">
            <span aria-hidden="true" className="mr-2 inline-block transition-transform group-open:rotate-90">▸</span>{title}
        </summary>
        <div className="space-y-3 border-t border-gray-100 px-4 pb-4 pt-3 text-sm text-gray-700 [overflow-wrap:anywhere]">{children}</div>
    </details>
);

const Tile = ({ label, value, tone }) => (
    <div className={`rounded-2xl border p-3 ${tone}`}>
        <div className="text-[12px] font-bold uppercase tracking-wide opacity-80">{label}</div>
        <div className="mt-0.5 text-lg font-extrabold leading-tight">{value}</div>
    </div>
);

const Bullets = ({ items }) => (
    <ul className="list-disc space-y-1 pl-5">{items.map((text) => <li key={text}>{text}</li>)}</ul>
);

export default function PatentStudy({ study, probability }) {
    if (!study) return null;
    const [exclusionLabel, exclusionTone] = EXCLUSION[study.exclusiones?.resultado] ?? ['—', 'bg-gray-100 text-gray-700'];
    const docs = Array.isArray(study.documentos) ? study.documentos : [];
    const sources = [...new Set((study.consultas ?? []).map((q) => q.fuente).filter(Boolean))];
    return (
        <section aria-labelledby="sec-estudio" className="space-y-4 rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 via-white to-blue-50/40 p-5 md:p-6">
            <div>
                <h2 id="sec-estudio" className="flex items-center gap-2 text-xl font-extrabold text-gray-900">⚖️ Estudio de patentabilidad</h2>
                <p className="mt-1 text-[13.5px] text-sem-text-2">Método MEPAT-U: filtro de exclusiones, búsqueda en tres niveles, comparación con el documento más cercano y puntaje con una rúbrica. Es un estudio preliminar, no un dictamen jurídico.</p>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Tile label="Puntaje" value={`${study.puntaje} / 100`} tone="border-blue-200 bg-blue-50 text-blue-900" />
                <Tile label="Probabilidad" value={probability ?? study.probabilidad} tone="border-emerald-200 bg-emerald-50 text-emerald-900" />
                <Tile label="Confianza de la búsqueda" value={study.confianza} tone="border-purple-200 bg-purple-50 text-purple-900" />
                <div className={`rounded-2xl border border-gray-200 p-3 ${exclusionTone}`}>
                    <div className="text-[12px] font-bold uppercase tracking-wide opacity-80">Filtro de exclusiones</div>
                    <div className="mt-0.5 text-[15px] font-extrabold leading-tight">{exclusionLabel}</div>
                </div>
            </div>

            {sources.length > 0 && (
                <p className="text-[13px] text-sem-text-2">
                    <b className="text-gray-900">Fuentes consultadas:</b> {sources.join(' · ')}
                    {study.reivindicaciones_analizadas?.length > 0 && <> · <b className="text-gray-900">Reivindicaciones leídas:</b> {study.reivindicaciones_analizadas.length} documentos</>}
                </p>
            )}

            <Block title="Cómo se obtuvo el puntaje">
                <ul aria-label="Criterios de la rúbrica" className="grid gap-2.5">
                    {CRITERIA.map(([key, name, weight]) => {
                        const value = study.scores?.[key] ?? 0;
                        return (
                            <li key={key} className="grid grid-cols-[9.5rem_1fr_auto] items-center gap-3">
                                <span className="font-semibold text-gray-900">{name} <span className="text-[12px] font-normal text-sem-text-2">({weight} pts)</span></span>
                                <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-gray-100"><span className={`block h-full rounded-full ${BAR[value]}`} style={{ width: `${(value / 3) * 100}%` }} /></span>
                                <span className="font-bold text-gray-900">{value}<span className="sr-only"> de 3</span><span aria-hidden="true"> / 3</span></span>
                            </li>
                        );
                    })}
                </ul>
                <p className="text-[13px] text-sem-text-2">Puntaje = suma de peso × valor/3, multiplicada por el factor de exclusiones ({study.factor_exclusion}). Alta desde 70, Media de 50 a 69.9, Baja por debajo de 50.</p>
                {study.exclusiones?.motivos?.length > 0 && <Bullets items={study.exclusiones.motivos} />}
            </Block>

            <Block title="Documentos más cercanos">
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-[13px]">
                        <caption className="sr-only">Documentos de patente más cercanos y su código</caption>
                        <thead>
                            <tr className="border-b text-xs font-extrabold uppercase tracking-wider text-gray-900">
                                <th scope="col" className="px-2 py-2">Código</th>
                                <th scope="col" className="px-2 py-2">Documento</th>
                                <th scope="col" className="px-2 py-2">Qué divulga</th>
                            </tr>
                        </thead>
                        <tbody>
                            {docs.map((d) => (
                                <tr key={d.numero} className="border-b border-gray-100 align-top">
                                    <td className="px-2 py-2"><span title={CODE_HELP[d.codigo]} className={`inline-block rounded-md border px-2 py-0.5 text-xs font-extrabold ${CODE_STYLE[d.codigo] ?? ''}`}>{d.codigo}</span></td>
                                    <td className="px-2 py-2">
                                        {safeHttpsUrl(d.url)
                                            ? <a href={d.url} target="_blank" rel="noopener noreferrer" className="link-action focus-ring rounded font-semibold">{d.numero}<span className="sr-only"> (abre Google Patents en otra pestaña)</span> ↗</a>
                                            : <span className="font-semibold">{d.numero}</span>}
                                        <span className="mt-0.5 block text-gray-900">{d.titulo}</span>
                                        <span className="block text-sem-text-2">{[d.titular, d.anio].filter(Boolean).join(' · ')}</span>
                                        {(d.fuentes?.length > 0 || d.reivindicaciones_leidas) && (
                                            <span className="mt-1 flex flex-wrap gap-1.5 text-[11.5px] font-semibold">
                                                {d.fuentes?.map((f) => <span key={f} className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-800">{f}</span>)}
                                                {d.reivindicaciones_leidas && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-800">Reivindicaciones leídas</span>}
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-2 py-2">{d.relevancia}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {study.documento_mas_cercano?.numero && <p><b className="text-gray-900">Documento más cercano:</b> {study.documento_mas_cercano.numero}. {study.documento_mas_cercano.por_que}</p>}
                <p className="text-[12.5px] text-sem-text-2">X: por sí solo afecta la novedad · Y: puede afectar el nivel inventivo si se combina con otro · A: estado general de la técnica.</p>
            </Block>

            <Block title="Comparación con la invención y nivel inventivo">
                {study.comparacion?.length > 0 && (
                    <ul className="space-y-2">
                        {study.comparacion.map((c) => (
                            <li key={c.elemento} className="flex flex-wrap items-start gap-2">
                                <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${STATE_STYLE[c.estado] ?? ''}`}>{STATE_LABEL[c.estado] ?? c.estado}</span>
                                <span><b className="text-gray-900">{c.elemento}.</b> {c.nota}</span>
                            </li>
                        ))}
                    </ul>
                )}
                {study.problema_tecnico_objetivo && <p><b className="text-gray-900">Problema técnico objetivo:</b> {study.problema_tecnico_objetivo}</p>}
                {study.analisis_nivel_inventivo && <p><b className="text-gray-900">Análisis del nivel inventivo:</b> {study.analisis_nivel_inventivo}</p>}
            </Block>

            <Block title="Ficha de la invención y estrategia de búsqueda">
                {study.ficha?.problema && <p><b className="text-gray-900">Problema:</b> {study.ficha.problema}</p>}
                {study.ficha?.solucion && <p><b className="text-gray-900">Solución:</b> {study.ficha.solucion}</p>}
                {study.ficha?.reivindicacion_candidata && <p className="rounded-xl bg-gray-50 p-3"><b className="text-gray-900">Reivindicación candidata:</b> {study.ficha.reivindicacion_candidata}</p>}
                {study.ficha?.elementos?.length > 0 && <><b className="text-gray-900">Elementos esenciales</b><Bullets items={study.ficha.elementos} /></>}
                {study.consultas?.length > 0 && (
                    <>
                        <b className="text-gray-900">Consultas realizadas</b>
                        <ol className="space-y-1.5">
                            {study.consultas.map((q) => (
                                <li key={`${q.fuente}-${q.nivel}-${q.consulta}`}>
                                    <span className="font-semibold text-gray-900">{q.fuente ? `${q.fuente}, nivel ${q.nivel}:` : `Nivel ${q.nivel}:`}</span> <code className="rounded bg-gray-100 px-1.5 py-0.5 text-[12.5px]">{q.consulta}</code> <span className="text-sem-text-2">· {q.resultados ?? 0} resultados</span>
                                </li>
                            ))}
                        </ol>
                    </>
                )}
                {study.cpc_verificadas?.length > 0 && (
                    <>
                        <b className="text-gray-900">Clasificaciones CPC halladas en los documentos</b>
                        <Bullets items={study.cpc_verificadas.map((c) => `${c.codigo}${c.descripcion ? ` — ${c.descripcion}` : ''}${c.documento ? ` (${c.documento})` : ''}`)} />
                    </>
                )}
                {!study.cpc_verificadas?.length && study.cpc_candidatas?.length > 0 && <><b className="text-gray-900">Clasificaciones CPC candidatas (por verificar)</b><Bullets items={study.cpc_candidatas} /></>}
            </Block>

            {study.npl_relevante?.length > 0 && (
                <Block title="Literatura científica relacionada">
                    <ul className="space-y-2">
                        {study.npl_relevante.map((a) => (
                            <li key={a.doi}>
                                {safeHttpsUrl(a.doi) || /^https:\/\/doi\.org\//.test(a.doi)
                                    ? <a href={a.doi} target="_blank" rel="noopener noreferrer" className="link-action focus-ring rounded font-semibold">{a.titulo}<span className="sr-only"> (abre el artículo en otra pestaña)</span> ↗</a>
                                    : <span className="font-semibold text-gray-900">{a.titulo}</span>}
                                <span className="block text-sem-text-2">{a.relevancia}</span>
                            </li>
                        ))}
                    </ul>
                </Block>
            )}

            <Block title="Riesgos, recomendaciones y límites">
                {study.riesgos?.length > 0 && <><b className="text-gray-900">Riesgos</b><Bullets items={study.riesgos} /></>}
                {study.recomendaciones?.length > 0 && <><b className="text-gray-900">Recomendaciones</b><Bullets items={study.recomendaciones} /></>}
                {study.limites?.length > 0 && <><b className="text-gray-900">Límites del estudio</b><Bullets items={study.limites} /></>}
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900">Este estudio no reemplaza la opinión de un agente de patentes ni el examen de la oficina (SIC). Úselo para decidir qué proyectos merecen una búsqueda y una redacción profesionales.</p>
            </Block>
        </section>
    );
}
