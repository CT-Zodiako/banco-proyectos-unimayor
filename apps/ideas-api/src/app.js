import express from 'express';
import { signSession, verifySession } from './session.js';
import { isInstitutionalIdentity } from './identity.js';

export const COOKIE_NAME = 'ideas_session';

const parseCookies = (header = '') => Object.fromEntries(
    header.split(';').map((p) => p.trim()).filter(Boolean).map((p) => {
        const i = p.indexOf('=');
        return [p.slice(0, i), p.slice(i + 1)];
    }),
);

export function createApp({ config, verifyToken, store, now = Date.now }) {
    const app = express();
    app.disable('x-powered-by');
    app.use(express.json({ limit: '16kb' }));
    // Nothing behind /api may be cached by the browser or a proxy.
    app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

    const cookieFlags = (maxAgeSeconds) =>
        `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${config.cookieSecure ? '; Secure' : ''}`;

    // The session names a registered user and its domain is checked again on every request.
    const requireUser = async (req, res, next) => {
        const session = verifySession(parseCookies(req.headers.cookie)[COOKIE_NAME], config.sessionSecret, { now: now() });
        const user = session?.email && (await store.findUser(session.email));
        if (!user || !isInstitutionalIdentity({ email: user.email, email_verified: true, hd: config.allowedDomain }, config.allowedDomain)) {
            return res.status(401).json({ error: 'login_required' });
        }
        req.user = user;
        return next();
    };

    // Public on purpose: the Google client id is not a secret and the page needs it to draw the login button.
    app.get('/api/auth/config', (req, res) => res.json({ googleClientId: config.googleClientId, allowedDomain: config.allowedDomain }));

    app.post('/api/auth/google', async (req, res) => {
        const credential = req.body?.credential;
        if (typeof credential !== 'string' || !credential) return res.status(400).json({ error: 'credential_required' });
        let claims;
        try {
            claims = await verifyToken(credential);
        } catch {
            return res.status(401).json({ error: 'invalid_token' });
        }
        if (!isInstitutionalIdentity(claims, config.allowedDomain)) {
            return res.status(403).json({ error: 'institutional_account_required' });
        }
        const { user, created } = await store.upsertUser({ email: claims.email, name: claims.name, picture: claims.picture }, now());
        const token = signSession({ email: user.email }, config.sessionSecret, { now: now(), ttlSeconds: config.sessionTtlSeconds });
        res.append('Set-Cookie', `${COOKIE_NAME}=${token}; ${cookieFlags(config.sessionTtlSeconds)}`);
        return res.json({ user: { email: user.email, name: user.name, picture: user.picture }, registered: created });
    });

    app.get('/api/auth/me', requireUser, (req, res) => {
        res.json({ user: { email: req.user.email, name: req.user.name, picture: req.user.picture } });
    });

    app.post('/api/auth/logout', (req, res) => {
        res.append('Set-Cookie', `${COOKIE_NAME}=; ${cookieFlags(0)}`);
        res.status(204).end();
    });

    app.get('/api/ideas', requireUser, async (req, res) => {
        res.json({ ideas: await store.listIdeas() });
    });

    app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));
    // Any other failure (e.g. a malformed JSON body) is a plain JSON error: no HTML and no stack trace.
    // eslint-disable-next-line no-unused-vars
    app.use((err, req, res, next) => res.status(err.status >= 400 && err.status < 500 ? err.status : 500).json({ error: err.status >= 400 && err.status < 500 ? 'bad_request' : 'server_error' }));
    return app;
}
