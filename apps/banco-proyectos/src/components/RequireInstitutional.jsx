import { LogOut, Lock } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { BANKS } from '../lib/banks';
import { INSTITUTIONAL_DOMAIN } from '../lib/auth/institutional';

// Guards the private banks (see odd/tasks/firebase-total.md). This is the interface; the real protection is firebase/firestore.rules,
// which refuse the data to anyone who is not a registered @unimayor.edu.co account.
const MESSAGES = {
    denied: `Solo pueden entrar cuentas institucionales @${INSTITUTIONAL_DOMAIN}. Elige tu correo institucional en la ventana de Google.`,
    error: 'No se pudo completar el registro. Intenta de nuevo en unos minutos.',
    unconfigured: 'El acceso con correo institucional aún no está configurado en este sitio.',
};

const GoogleMark = () => (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="w-[22px] h-[22px] flex-none">
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
        <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C1 16.3 0 20 0 24s1 7.7 2.6 10.8l7.9-6.1z" />
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
);

const BENEFITS = [
    ['🔬', 'Proyectos de investigación listos para explorar'],
    ['💡', 'Ideas y líneas con potencial de patente'],
    ['📚', 'Revistas y eventos recomendados para cada proyecto'],
];

// What a reload shows while Firebase restores the session: quiet blocks, not the sign-in panel (the page appears where the visitor was).
const SessionLoading = () => (
    <div role="status" aria-busy="true" className="min-h-[70vh] py-8">
        <span className="sr-only">Cargando tu sesión…</span>
        <div aria-hidden="true" className="space-y-4">
            {['h-9 w-72', 'h-4 w-[28rem] max-w-full', 'h-4 w-96 max-w-full'].map((size) => <i key={size} className={`block rounded-xl bg-gray-100 motion-safe:animate-pulse ${size}`} />)}
            <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, index) => <i key={index} className="block h-40 rounded-2xl bg-gray-100 motion-safe:animate-pulse" />)}
            </div>
        </div>
    </div>
);

// Split layout (design/ingreso-institucional/01-panel-dividido.html): brand and benefits on the left, the sign-in card on the right.
function GatePanel({ label, status, onSignIn, notice, code }) {
    useDocumentTitle(label);
    return (
        <div className="my-6 grid overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-xl min-[860px]:grid-cols-[1.05fr_1fr]">
            <section aria-label="Qué es el banco" className="relative flex flex-col justify-center gap-6 overflow-hidden bg-gradient-to-br from-institutional-blue via-[#0B5BB5] to-blue-600 px-7 py-10 text-white min-[860px]:px-12 min-[860px]:py-16">
                <span aria-hidden="true" className="pointer-events-none absolute -right-32 -top-28 h-[380px] w-[380px] rounded-full bg-institutional-yellow/15" />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-24 h-[280px] w-[280px] rounded-full bg-white/10" />
                <p className="relative m-0 inline-flex w-fit items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[14px] font-bold">
                    <Lock size={14} aria-hidden="true" /> Acceso institucional
                </p>
                <h1 className="relative m-0 text-[34px] font-extrabold leading-[1.15] min-[860px]:text-[40px] max-w-[16ch]">{label}</h1>
                <p className="relative m-0 max-w-[44ch] text-[19px] text-blue-100">
                    Tus ideas de investigación, <strong className="text-institutional-yellow">en un solo lugar</strong>. Solo para la comunidad de la institución.
                </p>
                <ul className="relative m-0 grid list-none gap-3.5 p-0">
                    {BENEFITS.map(([emoji, text]) => (
                        <li key={text} className="flex items-center gap-4 text-[18px] font-medium leading-snug">
                            <span aria-hidden="true" className="grid h-[54px] w-[54px] flex-none place-items-center rounded-2xl border border-white/25 bg-white/20 text-[30px] shadow-sm">{emoji}</span>
                            {text}
                        </li>
                    ))}
                </ul>
            </section>

            <section aria-label="Ingreso" className="grid place-items-center bg-institutional-light p-6 min-[860px]:p-10">
                {(
                    <div className="w-full max-w-[440px] rounded-[20px] border border-gray-200 bg-white p-7 shadow-[0_20px_50px_rgba(15,23,42,.08)] min-[860px]:p-9">
                        <span className="badge badge-area">@{INSTITUTIONAL_DOMAIN}</span>
                        <h2 className="mb-1.5 mt-3.5 text-2xl font-extrabold leading-tight text-gray-900">Ingresa con tu correo institucional</h2>
                        <p className="m-0 mb-5 text-sem-text-2">Un clic y listo. Si es tu primer ingreso, tu cuenta se registra sola.</p>
                        {MESSAGES[status] && (
                            <p role="alert" className="mb-3.5 rounded-[10px] border border-institutional-yellow bg-sem-attention-bg p-3 text-sm text-institutional-dark">
                                {MESSAGES[status]}
                                {status === 'error' && code && <span className="mt-1 block text-[12px] text-sem-text-2">Código: {code}</span>}
                            </p>
                        )}
                        {notice === 'popup-closed' && status === 'anon' && (
                            <p role="alert" className="mb-3.5 rounded-[10px] border border-institutional-yellow bg-sem-attention-bg p-3 text-sm text-institutional-dark">
                                La ventana de Google se cerró antes de terminar el ingreso. Si ya habías elegido tu cuenta, tu navegador puede estar bloqueando las ventanas emergentes o las cookies de terceros para este sitio: permítelas e inténtalo otra vez.
                                {code && <span className="mt-1 block text-[12px] text-sem-text-2">Código: {code}</span>}
                            </p>
                        )}
                        {status !== 'unconfigured' && (
                            <button
                                type="button"
                                onClick={onSignIn}
                                className="focus-ring inline-flex min-h-[50px] w-full items-center justify-center gap-3 rounded-xl border border-sem-control-line bg-white px-6 text-base font-semibold text-gray-800 transition-shadow hover:border-institutional-blue hover:shadow-[0_6px_18px_rgba(0,66,138,.18)]"
                            >
                                <GoogleMark /> Continuar con Google
                            </button>
                        )}
                        <p className="mt-[18px] flex items-start gap-2.5 rounded-xl border border-sem-area-line bg-sem-area-bg p-3 text-sm text-blue-900">
                            <span aria-hidden="true">ℹ️</span>
                            <span>En la ventana de Google elige tu cuenta <strong>@{INSTITUTIONAL_DOMAIN}</strong>. Las cuentas personales no tienen acceso.</span>
                        </p>
                        <p className="mb-0 mt-5 text-center text-[13px] text-sem-text-2">Solo se guarda tu correo y tu nombre.</p>
                    </div>
                )}
            </section>
        </div>
    );
}

// Two equal pills under the header, email on the left and sign-out on the right: the signed-in email (translucent green) and the sign-out button (translucent red).
const PILL = 'inline-flex min-h-[52px] min-w-[240px] items-center justify-center gap-2.5 rounded-2xl border px-5 py-2.5 text-[17px] shadow-sm';
export function AccountBar({ user, onSignOut }) {
    return (
        <div className="mb-5 mt-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6 sm:mt-6">
            <p className={`${PILL} border-emerald-500/40 bg-emerald-500/15 text-emerald-950`}>
                <span aria-hidden="true" className="text-xl">👤</span>
                <span className="min-w-0 [overflow-wrap:anywhere]">Sesión de <strong>{user.email}</strong></span>
            </p>
            <button type="button" onClick={onSignOut} className={`${PILL} focus-ring border-red-500/40 bg-red-500/15 font-semibold text-red-900 transition-colors hover:bg-red-500/25`}>
                <LogOut size={20} aria-hidden="true" /> Cerrar sesión
            </button>
        </div>
    );
}

/** Renders `children` only for a signed-in, registered institutional account; otherwise the sign-in panel, titled with the bank's label or with `title` (pages that are not a bank). */
export default function RequireInstitutional({ bank, title, children }) {
    const { status, user, signIn, signOut, notice, code } = useAuth();
    // While Firebase restores the session (a reload) the page shows a neutral loading state, never the sign-in panel.
    if (status === 'loading') return <SessionLoading />;
    if (status !== 'ready') return <GatePanel label={title ?? BANKS[bank].label} status={status} onSignIn={signIn} notice={notice} code={code} />;
    return (
        <div>
            <AccountBar user={user} onSignOut={signOut} />
            {children}
        </div>
    );
}
