import { Fragment } from 'react';
import { Cpu, Layers, Target, ListChecks, Globe } from 'lucide-react';
import TechIcon from './TechIcon';

// Section title with one line that says what the section is for. The id labels the <section>.
export const SectionHeading = ({ id, Icon, title, help }) => (
    <div className="mb-4">
        <h2 id={id} className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Icon size={20} className="text-gray-700 flex-none" aria-hidden="true" />
            {title}
        </h2>
        <p className="mt-1 text-[13.5px] text-sem-text-2">{help}</p>
    </div>
);

// Hardware and software tables: .tech-table paints the --tn-* hue of a tone class (tn-journals teal, tn-events purple)
// as a fading tint, the same hue as the «Dónde publicar» and «Ver eventos» buttons.
const TECH_TABLE_WRAP = 'tech-table overflow-x-auto rounded-xl border shadow-sm backdrop-blur-sm';
const TECH_TABLE_HEAD = 'tech-table-head border-b text-xs font-extrabold uppercase tracking-wider text-gray-900';
const TECH_TABLE_ROW = 'tech-table-row transition-colors';

// Name of a hardware or software item with its icon before it (official brand logo or generic icon, src/lib/tech-icons.js).
const TechName = ({ name, kind }) => (
    <span className="tech-name">
        <TechIcon name={name} kind={kind} />
        {name}
    </span>
);


/** Hardware and software tables, steps, objectives, impact and references of a project (the same page body for the project bank and the patent ideas). */
const ProjectTechGrid = ({ project }) => (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-gray-200">
                {/* Left Column - Tech details */}
                <div className="md:col-span-2 min-w-0 space-y-10">
                    {/* Hardware Necesario - Tabla */}
                    <section aria-labelledby="sec-hardware">
                        <SectionHeading id="sec-hardware" Icon={Cpu} title="Hardware necesario" help="Componentes físicos que necesitas: placas, sensores y actuadores, con su función." />
                        <div className={`${TECH_TABLE_WRAP} tn-journals`}>
                            <table className="w-full text-left border-collapse">
                                <caption className="sr-only">Componentes de hardware del proyecto</caption>
                                <thead>
                                    <tr className={TECH_TABLE_HEAD}>
                                        <th scope="col" className="py-3 px-4 w-12 text-center">#</th>
                                        <th scope="col" className="py-3 px-4">Componente</th>
                                        <th scope="col" className="py-3 px-4">Categoría</th>
                                        <th scope="col" className="py-3 px-4">Función / Especificación</th>
                                    </tr>
                                </thead>
                                <tbody className="tech-table-body text-sm">
                                    {project.hardware_tabla ? (
                                        project.hardware_tabla.map((item, i) => (
                                            <tr key={i} className={TECH_TABLE_ROW}>
                                                <td className="py-3 px-4 text-center font-bold text-sem-text-2 text-xs">{i + 1}</td>
                                                <td className="py-3 px-4 font-semibold text-gray-900"><TechName name={item.componente} kind="hardware" /></td>
                                                <td className="py-3 px-4">
                                                    <span className="badge badge-tone">
                                                        {item.categoria || 'Hardware'}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-[13px] text-gray-700 font-normal leading-relaxed">{item.funcion || '-'}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        project.hardware.map((item, i) => (
                                            <tr key={i} className={TECH_TABLE_ROW}>
                                                <td className="py-3 px-4 text-center font-bold text-sem-text-2 text-xs">{i + 1}</td>
                                                <td className="py-3 px-4 font-semibold text-gray-900" colSpan={3}><TechName name={item} kind="hardware" /></td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Software y Plataformas - Tabla */}
                    <section aria-labelledby="sec-software">
                        <SectionHeading id="sec-software" Icon={Layers} title="Software y plataformas" help="Herramientas, lenguajes y plataformas que se usan, con su tipo y su uso." />
                        <div className={`${TECH_TABLE_WRAP} tn-events`}>
                            <table className="w-full text-left border-collapse">
                                <caption className="sr-only">Herramientas de software del proyecto</caption>
                                <thead>
                                    <tr className={TECH_TABLE_HEAD}>
                                        <th scope="col" className="py-3 px-4 w-12 text-center">#</th>
                                        <th scope="col" className="py-3 px-4">Herramienta</th>
                                        <th scope="col" className="py-3 px-4">Tipo</th>
                                        <th scope="col" className="py-3 px-4">Descripción / Uso</th>
                                    </tr>
                                </thead>
                                <tbody className="tech-table-body text-sm">
                                    {project.software_tabla ? (
                                        project.software_tabla.map((item, i) => (
                                            <tr key={i} className={TECH_TABLE_ROW}>
                                                <td className="py-3 px-4 text-center font-bold text-sem-text-2 text-xs">{i + 1}</td>
                                                <td className="py-3 px-4 font-semibold text-gray-900"><TechName name={item.herramienta} kind="software" /></td>
                                                <td className="py-3 px-4">
                                                    <span className="badge badge-tone">
                                                        {item.tipo || 'Software'}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-[13px] text-gray-700 font-normal leading-relaxed">{item.descripcion || '-'}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        project.software.map((item, i) => (
                                            <tr key={i} className={TECH_TABLE_ROW}>
                                                <td className="py-3 px-4 text-center font-bold text-sem-text-2 text-xs">{i + 1}</td>
                                                <td className="py-3 px-4 font-semibold text-gray-900" colSpan={3}><TechName name={item} kind="software" /></td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section aria-labelledby="sec-pasos">
                        <SectionHeading id="sec-pasos" Icon={ListChecks} title="Pasos de implementación" help="El orden sugerido para construir el proyecto, paso a paso." />
                        <ol className="space-y-3">
                            {project.pasos.map((paso, i) => (
                                <li key={i} className="flex items-start gap-4 p-4 bg-white border border-gray-200 rounded-xl shadow-sm">
                                    <span className="flex-shrink-0 w-6 h-6 bg-institutional-blue text-white rounded-full flex items-center justify-center text-xs font-bold" aria-hidden="true">
                                        {i + 1}
                                    </span>
                                    <span className="text-gray-900 text-sm font-medium"><span className="sr-only">Paso {i + 1}: </span>{paso}</span>
                                </li>
                            ))}
                        </ol>
                    </section>
                </div>

                {/* Right Column - Goals & Apps */}
                <div className="min-w-0 space-y-10">
                    <section aria-labelledby="sec-objetivos" className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                        <SectionHeading id="sec-objetivos" Icon={Target} title="Objetivos" help="Qué busca lograr el proyecto." />
                        <ul className="space-y-2">
                            {project.objetivos.map((obj, i) => {
                                if (obj.includes("Objetivo General")) {
                                    const text = obj.replace(/🎯?\s*Objetivo General:?\s*/i, "").trim();
                                    return (
                                        <Fragment key={i}>
                                            <li className="text-sm font-bold text-gray-900 mt-4 first:mt-0">
                                                🎯 Objetivo general
                                            </li>
                                            <li className="text-sm text-gray-700 leading-relaxed ml-4">
                                                • {text}
                                            </li>
                                        </Fragment>
                                    );
                                }

                                if (obj.includes("Objetivos Específicos")) {
                                    return (
                                        <li key={i} className="text-sm font-bold text-gray-900 mt-4">
                                            📌 Objetivos específicos
                                        </li>
                                    );
                                }

                                if (obj.startsWith("•")) {
                                    return (
                                        <li key={i} className="text-sm text-gray-700 leading-relaxed ml-4">
                                            {obj}
                                        </li>
                                    );
                                }

                                return (
                                    <li key={i} className="text-sm text-gray-700 leading-relaxed">
                                        {obj}
                                    </li>
                                );
                            })}
                        </ul>
                    </section>

                    <section aria-labelledby="sec-impacto" className="bg-institutional-blue p-6 rounded-2xl text-white shadow-sm">
                        <div className="mb-4">
                            <h2 id="sec-impacto" className="text-lg font-bold flex items-center gap-2">
                                <Globe size={20} className="text-institutional-yellow flex-none" aria-hidden="true" />
                                Impacto real
                            </h2>
                            <p className="mt-1 text-[13.5px] text-blue-100">Dónde puede aplicarse lo que se construye.</p>
                        </div>
                        <ul className="space-y-3">
                            {project.aplicaciones.map((app, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm">
                                    <div className="w-1.5 h-1.5 bg-institutional-yellow rounded-full mt-1.5 flex-shrink-0" aria-hidden="true" />
                                    {app}
                                </li>
                            ))}
                        </ul>
                    </section>

                    {project.referencias.length > 0 && (
                        <section aria-labelledby="sec-referencias" className="p-4 border-2 border-dashed border-gray-300 rounded-2xl">
                            <h2 id="sec-referencias" className="text-sm font-bold text-gray-900 uppercase tracking-widest">Referencias</h2>
                            <p className="mt-1 mb-3 text-[13px] text-sem-text-2">Fuentes para profundizar.</p>
                            {/* The data holds each reference as a citation text (scripts/projects-validation.mjs). */}
                            <ul className="space-y-2">
                                {project.referencias.map((ref, i) => (
                                    <li key={i} className="text-sm leading-snug text-sem-text-2 [overflow-wrap:anywhere]">{ref}</li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </div>
);

export default ProjectTechGrid;
