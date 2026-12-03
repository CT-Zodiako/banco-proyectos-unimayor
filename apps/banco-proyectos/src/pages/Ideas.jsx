import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lock, LogOut, RefreshCw } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { ApiError, getAuthConfig, getSession, listIdeas, loginWithGoogle, logout } from '../lib/ideasApi';
import { loadGoogleIdentity } from '../lib/googleIdentity';

const SOURCES = { idea: 'Idea del laboratorio', linea: 'Línea de investigación de un proyecto' };
const normalize = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function LoginPanel({ onLoggedIn }) {
    const buttonRef = useRef(null);
    const [error, setError] = useState('');
    const [unavailable, setUnavailable] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [config, google] = await Promise.all([getAuthConfig(), loadGoogleIdentity()]);
                if (cancelled) return;
                google.initialize({
                    client_id: config.googleClientId,
                    hd: config.allowedDomain,
                    callback: async ({ credential }) => {
                        setError('');
                        try {
                            onLoggedIn((await loginWithGoogle(credential)).user);
                        } catch (err) {
                            setError(err instanceof ApiError && err.status === 403
                                ? `Solo pueden entrar cuentas institucionales @${config.allowedDomain}. Cierra la sesión de Google que usaste e ingresa con tu correo institucional.`
                                : 'No se pudo iniciar sesión. Intenta de nuevo en unos minutos.');
                        }
                    },
                });
                google.renderButton(buttonRef.current, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'es' });
            } catch {
                if (!cancelled) setUnavailable(true);
            }
        })();
        return () => { cancelled = true; };
    }, [onLoggedIn]);

    return (
        <section className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4 max-w-xl">
            <h2 className="text-xl font-bold text-gray-900">Acceso con correo institucional</h2>
            <p className="text-gray-700">
                Este banco reúne ideas con potencial de patente. Por eso solo se puede ver con una cuenta
                {' '}<strong>@unimayor.edu.co</strong>; si es tu primer ingreso, tu cuenta se registra automáticamente.
            </p>
            <div ref={buttonRef} />
            {unavailable && <p role="alert" className="text-gray-800">No se pudo cargar el inicio de sesión de Google. Revisa tu conexión e intenta de nuevo.</p>}
            {error && <p role="alert" className="text-gray-900 bg-sem-attention-bg border border-institutional-yellow rounded-lg p-3">{error}</p>}
        </section>
    );
}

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

function IdeasList({ user, onLoggedOut }) {
    const [ideas, setIdeas] = useState(null);
    const [query, setQuery] = useState('');
    const [source, setSource] = useState('');
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setError('');
        try {
            setIdeas(await listIdeas());
        } catch (err) {
            if (err instanceof ApiError && err.status === 401) onLoggedOut();
            else setError('No se pudieron cargar las ideas. Intenta de nuevo.');
        }
    }, [onLoggedOut]);
    useEffect(() => { load(); }, [load]);

    const shown = useMemo(() => {
        const q = normalize(query);
        return (ideas ?? []).filter((i) => (!source || i.source === source)
            && (!q || normalize(`${i.id} ${i.titulo} ${i.area} ${i.familia}`).includes(q)));
    }, [ideas, query, source]);

    const exit = async () => { await logout().catch(() => {}); onLoggedOut(); };

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-gray-800">Sesión de <strong>{user.email}</strong></p>
                <div className="flex gap-2">
                    <button type="button" onClick={load} className="btn btn-secondary focus-ring"><RefreshCw size={16} aria-hidden="true" /> Actualizar</button>
                    <button type="button" onClick={exit} className="btn btn-secondary focus-ring"><LogOut size={16} aria-hidden="true" /> Cerrar sesión</button>
                </div>
            </div>
            <div className="flex flex-wrap gap-4">
                <div>
                    <label htmlFor="ideas-q" className="block text-sm font-semibold text-gray-800">Buscar en el banco de ideas</label>
                    <input id="ideas-q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 w-72 focus-ring" />
                </div>
                <div>
                    <label htmlFor="ideas-source" className="block text-sm font-semibold text-gray-800">Tipo</label>
                    <select id="ideas-source" value={source} onChange={(e) => setSource(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 focus-ring">
                        <option value="">Todos</option>
                        {Object.entries(SOURCES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </div>
            </div>
            {error && <p role="alert" className="text-gray-900">{error}</p>}
            {ideas && <p aria-live="polite" className="text-sm text-gray-700">{shown.length} de {ideas.length} ideas</p>}
            <div className="grid gap-4">{shown.map((idea) => <IdeaCard key={idea.id} idea={idea} />)}</div>
        </div>
    );
}

const Ideas = () => {
    useDocumentTitle('Banco de ideas');
    const [user, setUser] = useState(undefined); // undefined = checking, null = no session
    useEffect(() => {
        let cancelled = false;
        getSession().then((u) => !cancelled && setUser(u), () => !cancelled && setUser(null));
        return () => { cancelled = true; };
    }, []);
    const onLoggedOut = useCallback(() => setUser(null), []);

    return (
        <div className="space-y-6">
            <PageHeader hue="projects" icon={<Lock size={22} />} eyebrow="Acceso restringido" title="Banco de ideas" hideSaved>
                Ideas de investigación con potencial de patente, solo para la comunidad con correo @unimayor.edu.co.
            </PageHeader>
            {user === undefined && <p role="status" className="text-gray-700">Verificando tu sesión…</p>}
            {user === null && <LoginPanel onLoggedIn={setUser} />}
            {user && <IdeasList user={user} onLoggedOut={onLoggedOut} />}
        </div>
    );
};

export default Ideas;
