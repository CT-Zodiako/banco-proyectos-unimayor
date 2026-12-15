import { FileText } from 'lucide-react';

// Only https links are rendered: the data comes from Firestore, never trust it as markup or as a scheme.
const isHttps = (value) => { try { return new URL(String(value)).protocol === 'https:'; } catch { return false; } };

/** «Artículos asociados» of a project: real scientific papers on its topic, each title links straight to the article. */
export default function ArticlesCard({ articles }) {
    const list = Array.isArray(articles) ? articles.filter((a) => a?.titulo && isHttps(a.url)) : [];
    if (list.length === 0) return null;
    return (
        <section aria-labelledby="opp-articulos" className="tn-projects hue-card bg-white border border-gray-100 rounded-2xl shadow-sm px-5 py-[18px] grid gap-3 content-start">
            <h2 id="opp-articulos" className="m-0 flex items-center gap-2.5 text-[17px] font-bold text-gray-900">
                <span className="type-chip grid h-9 w-9 flex-none place-items-center rounded-full" aria-hidden="true"><FileText size={18} /></span>
                Artículos asociados
            </h2>
            <p className="m-0 text-sm text-gray-700">Lecturas científicas relacionadas con el tema del proyecto. Abra el título para ir directo al artículo.</p>
            <ol className="m-0 grid list-none gap-2.5 p-0">
                {list.map((article, index) => (
                    <li key={article.url} className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white/70 px-3.5 py-2.5 [overflow-wrap:anywhere]">
                        <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-institutional-blue text-xs font-bold text-white">{index + 1}</span>
                        <div className="min-w-0">
                            <a href={article.url} target="_blank" rel="noopener noreferrer" className="link-action focus-ring rounded text-[15px] font-semibold leading-snug">
                                {article.titulo}<span className="sr-only"> (abre el artículo en otra pestaña)</span> ↗
                            </a>
                            <p className="m-0 mt-0.5 text-[13px] text-sem-text-2">
                                {[article.autores, article.revista, article.anio].filter(Boolean).join(' · ')}
                            </p>
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
}
