// Client of the private Banco de ideas API (apps/ideas-api, same origin under /api). The ideas are never part of the
// bundle or of public/data: they only arrive here, after the server accepted an @unimayor.edu.co session.

export class ApiError extends Error {
    constructor(status, code) {
        super(code || `HTTP ${status}`);
        this.status = status;
        this.code = code;
    }
}

async function request(path, { method = 'GET', body } = {}) {
    const res = await fetch(path, {
        method,
        credentials: 'same-origin',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new ApiError(res.status, payload?.error);
    }
    return res.status === 204 ? null : res.json();
}

export const getAuthConfig = () => request('/api/auth/config');
export const getSession = () => request('/api/auth/me').then((r) => r.user);
export const loginWithGoogle = (credential) => request('/api/auth/google', { method: 'POST', body: { credential } });
export const logout = () => request('/api/auth/logout', { method: 'POST' });
export const listIdeas = () => request('/api/ideas').then((r) => r.ideas);
