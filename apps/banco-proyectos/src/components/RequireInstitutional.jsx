import { LogOut, Lock } from 'lucide-react';
import PageHeader from './PageHeader';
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

function GatePanel({ bank, status, onSignIn }) {
    const { label } = BANKS[bank];
    useDocumentTitle(label);
    return (
        <div className="space-y-6">
            <PageHeader hue="projects" icon={<Lock size={22} />} eyebrow="Acceso restringido" title={label} hideSaved>
                Para entrar debes registrarte con tu correo @{INSTITUTIONAL_DOMAIN}.
            </PageHeader>
            {status === 'loading' && <p role="status" className="text-gray-700">Verificando tu sesión…</p>}
            {status !== 'loading' && (
                <section className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4 max-w-xl">
                    <h2 className="text-xl font-bold text-gray-900">Acceso con correo institucional</h2>
                    <p className="text-gray-700">
                        Los proyectos solo se pueden ver con una cuenta <strong>@{INSTITUTIONAL_DOMAIN}</strong>; si es tu primer ingreso,
                        tu cuenta se registra automáticamente.
                    </p>
                    {MESSAGES[status] && (
                        <p role="alert" className="text-gray-900 bg-sem-attention-bg border border-institutional-yellow rounded-lg p-3">{MESSAGES[status]}</p>
                    )}
                    {status !== 'unconfigured' && (
                        <button type="button" onClick={onSignIn} className="btn btn-primary focus-ring">Ingresar con Google</button>
                    )}
                </section>
            )}
        </div>
    );
}

export function AccountBar({ user, onSignOut }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <p className="text-sm text-gray-800">Sesión de <strong>{user.email}</strong></p>
            <button type="button" onClick={onSignOut} className="btn btn-secondary focus-ring"><LogOut size={16} aria-hidden="true" /> Cerrar sesión</button>
        </div>
    );
}

/** Renders `children` only for a signed-in, registered institutional account; otherwise the sign-in panel of `bank`. */
export default function RequireInstitutional({ bank, children }) {
    const { status, user, signIn, signOut } = useAuth();
    if (status !== 'ready') return <GatePanel bank={bank} status={status} onSignIn={signIn} />;
    return (
        <div>
            <AccountBar user={user} onSignOut={signOut} />
            {children}
        </div>
    );
}
