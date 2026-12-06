import { Link, useLocation } from 'react-router-dom';
import GlobalSearch from './GlobalSearch';
import logo from '../assets/logo.png';
import { EVENTS_URL, PUBLISH_URL } from '../lib/links';
import { prefetchRoute } from '../lib/routeChunks';

// `match` lists the paths that belong to each item, so the item stays marked on its sub-pages too
// (a project page belongs to "Proyectos"). Each item is a pill with its own hue and emoji (the emoji is decoration; the text names the link).
const ITEMS = [
    { to: '/proyectos', label: 'Proyectos de investigación', emoji: '🔬', match: ['/proyectos', '/proyecto'], idle: 'bg-sky-400/20 border-sky-200/40 hover:bg-sky-400/35' },
    { to: '/patentes', label: 'Proyectos de patentes', emoji: '💡', match: ['/patentes', '/patente'], idle: 'bg-amber-300/20 border-amber-200/40 hover:bg-amber-300/35' },
    { to: EVENTS_URL, label: 'Eventos académicos', emoji: '📅', match: [EVENTS_URL], idle: 'bg-purple-400/25 border-purple-200/40 hover:bg-purple-400/40' },
    { to: PUBLISH_URL, label: 'Dónde publicar', emoji: '📚', match: [PUBLISH_URL], idle: 'bg-teal-300/20 border-teal-200/40 hover:bg-teal-300/35' },
    { to: '/oportunidades', label: 'Mis oportunidades', emoji: '⭐', match: ['/oportunidades'], idle: 'bg-rose-300/20 border-rose-200/40 hover:bg-rose-300/35' },
];

const isOn = (pathname, paths) => paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-institutional-yellow';

const Navbar = () => {
    const { pathname } = useLocation();

    return (
        <header className="bg-institutional-blue text-white shadow-md sticky top-0 z-50">
            <nav aria-label="Principal">
                <div className="page-container min-h-20 flex flex-wrap items-stretch justify-between gap-x-6 min-[1280px]:flex-nowrap min-[1280px]:gap-x-4 min-[1536px]:gap-x-6">
                    <Link
                        to="/"
                        aria-current={pathname === '/' ? 'page' : undefined}
                        className={`my-2 flex min-w-0 items-center gap-3 rounded-2xl border border-white/30 bg-white/10 px-3 py-1.5 shadow-sm transition-colors hover:bg-white/15 min-[1536px]:gap-4 ${FOCUS}`}
                    >
                        <div className="bg-white p-1 rounded-sm flex-none">
                            <img src={logo} alt="" width="421" height="391" decoding="async" className="h-10 w-auto max-w-none" />
                        </div>
                        <div className="flex min-w-0 flex-col">
                            <span title="Institución Universitaria Colegio Mayor del Cauca" className="min-[1280px]:truncate text-[15px] sm:text-lg font-bold leading-tight">Institución Universitaria Colegio Mayor del Cauca</span>
                            <span className="min-[1280px]:truncate text-sm font-light opacity-90">Laboratorio de Física y Sistemas Embebidos</span>
                            <span className="sr-only">. Ir al inicio</span>
                        </div>
                    </Link>

                    <ul className="flex flex-wrap items-center gap-2 py-2 text-[16px] min-[1280px]:flex-none min-[1280px]:flex-nowrap">
                        {ITEMS.map(({ to, label, emoji, match, idle }) => {
                            const current = isOn(pathname, match);
                            return (
                                <li key={to} className="flex">
                                    <Link
                                        to={to}
                                        aria-current={current ? 'page' : undefined}
                                        onMouseEnter={() => prefetchRoute(to)}
                                        onFocus={() => prefetchRoute(to)}
                                        onTouchStart={() => prefetchRoute(to)}
                                        className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 transition-colors min-[1024px]:max-[1535px]:px-2.5 ${FOCUS} ${current
                                            ? 'border-white bg-white font-bold text-institutional-blue shadow-md'
                                            : `${idle} font-semibold text-white`}`}
                                    >
                                        <span aria-hidden="true" className="flex-none text-xl leading-none">{emoji}</span>
                                        {label}
                                    </Link>
                                </li>
                            );
                        })}
                        <li className="flex items-center max-md:ml-auto md:ml-2 min-[1024px]:max-[1535px]:ml-1">
                            <GlobalSearch />
                        </li>
                    </ul>
                </div>
            </nav>
        </header>
    );
};

export default Navbar;
