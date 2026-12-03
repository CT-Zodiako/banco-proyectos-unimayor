/** Reads the environment; fails fast (at boot) on anything that would weaken the login. */
export function loadConfig(env = process.env) {
    const sessionSecret = env.SESSION_SECRET ?? '';
    if (sessionSecret.length < 32) throw new Error('SESSION_SECRET must be set and at least 32 characters long');
    const googleClientId = env.GOOGLE_CLIENT_ID ?? '';
    if (!googleClientId) throw new Error('GOOGLE_CLIENT_ID must be set');
    return {
        port: Number(env.PORT) || 3000,
        sessionSecret,
        googleClientId,
        allowedDomain: (env.ALLOWED_DOMAIN || 'unimayor.edu.co').toLowerCase(),
        sessionTtlSeconds: Number(env.SESSION_TTL_SECONDS) || 8 * 3600,
        // Secure cookies need HTTPS; Railway terminates it. Set INSECURE_COOKIES=1 only for local http development.
        cookieSecure: env.INSECURE_COOKIES !== '1',
    };
}
