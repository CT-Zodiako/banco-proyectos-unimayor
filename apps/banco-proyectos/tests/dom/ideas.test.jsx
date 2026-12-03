import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './helpers.jsx';

const IDEAS = [
    { id: 'SBC-1', source: 'idea', area: 'SBC-IoT', familia: 'IoT y sistemas embebidos', titulo: 'Nodos sin batería de prueba', proteccion: 'Patente de invención', data: { Puntaje: 80, 'Qué se podría proteger': 'Un circuito secreto' } },
    { id: 'proj_001', source: 'linea', area: 'SBC-IoT', familia: 'IoT y sistemas embebidos', titulo: 'Línea de monitoreo de prueba', proteccion: 'Modelo de utilidad', data: { Puntaje: 60 } },
];
const USER = { email: 'ana@unimayor.edu.co', name: 'Ana Pérez', picture: null };
const json = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

/** Stubs the Banco de ideas API. `state.user` is who the server considers logged in; `login` decides the answer to a credential. */
function mockApi({ user = null, login = () => json(200, { user: USER, registered: true }) } = {}) {
    const state = { user, calls: [] };
    vi.stubGlobal('fetch', vi.fn(async (url, init = {}) => {
        const path = new URL(url, 'http://localhost').pathname;
        state.calls.push(`${init.method ?? 'GET'} ${path}`);
        if (path === '/api/auth/config') return json(200, { googleClientId: 'cid', allowedDomain: 'unimayor.edu.co' });
        if (path === '/api/auth/me') return state.user ? json(200, { user: state.user }) : json(401, { error: 'login_required' });
        if (path === '/api/auth/google') {
            const res = login(JSON.parse(init.body).credential);
            if (res.ok) state.user = USER;
            return res;
        }
        if (path === '/api/auth/logout') { state.user = null; return { ok: true, status: 204, json: async () => ({}) }; }
        if (path === '/api/ideas') return state.user ? json(200, { ideas: IDEAS }) : json(401, { error: 'login_required' });
        return json(404, {});
    }));
    return state;
}

/** window.google stub: remembers the initialize() config so a test can play the Google callback. */
function mockGoogle() {
    const google = { config: null, buttons: 0 };
    window.google = { accounts: { id: {
        initialize: (config) => { google.config = config; },
        renderButton: () => { google.buttons += 1; },
    } } };
    return google;
}

describe('/ideas (private Banco de ideas)', () => {
    let google;
    beforeEach(() => { google = mockGoogle(); });
    afterEach(() => { delete window.google; vi.unstubAllGlobals(); });

    it('without a session it only asks for the institutional login and never requests the ideas', async () => {
        const api = mockApi();
        await renderApp('/ideas');
        expect(await screen.findByRole('heading', { level: 1, name: 'Banco de ideas' })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: 'Acceso con correo institucional' })).toBeTruthy();
        await waitFor(() => expect(google.buttons).toBe(1));
        expect(google.config).toMatchObject({ client_id: 'cid', hd: 'unimayor.edu.co' });
        expect(api.calls).not.toContain('GET /api/ideas');
        expect(screen.queryByText('Nodos sin batería de prueba')).toBeNull();
    });

    it('a successful Google login registers the session and shows the ideas', async () => {
        const api = mockApi();
        await renderApp('/ideas');
        await waitFor(() => expect(google.config).not.toBeNull());
        google.config.callback({ credential: 'tok' });
        expect(await screen.findByText('Nodos sin batería de prueba')).toBeTruthy();
        expect(screen.getByText('Línea de monitoreo de prueba')).toBeTruthy();
        expect(screen.getByText(/ana@unimayor\.edu\.co/)).toBeTruthy();
        expect(api.calls).toEqual(expect.arrayContaining(['POST /api/auth/google', 'GET /api/ideas']));
    });

    it('an account outside @unimayor.edu.co gets a clear message and no ideas', async () => {
        const api = mockApi({ login: () => json(403, { error: 'institutional_account_required' }) });
        await renderApp('/ideas');
        await waitFor(() => expect(google.config).not.toBeNull());
        google.config.callback({ credential: 'tok' });
        const alert = await screen.findByRole('alert');
        expect(alert.textContent).toMatch(/@unimayor\.edu\.co/);
        expect(api.calls).not.toContain('GET /api/ideas');
        expect(screen.queryByText('Nodos sin batería de prueba')).toBeNull();
    });

    it('a visitor that already has a session sees the ideas without logging in again, and can filter them', async () => {
        mockApi({ user: USER });
        await renderApp('/ideas');
        expect(await screen.findByText('Nodos sin batería de prueba')).toBeTruthy();
        await userEvent.type(screen.getByRole('searchbox', { name: /Buscar/ }), 'monitoreo');
        expect(screen.queryByText('Nodos sin batería de prueba')).toBeNull();
        expect(screen.getByText('Línea de monitoreo de prueba')).toBeTruthy();
    });

    it('each idea opens its full detail', async () => {
        mockApi({ user: USER });
        await renderApp('/ideas');
        const card = (await screen.findByText('Nodos sin batería de prueba')).closest('article');
        await userEvent.click(within(card).getByText(/Ver detalle/));
        expect(within(card).getByText('Un circuito secreto')).toBeTruthy();
    });

    it('logging out returns to the login view and removes the ideas from the page', async () => {
        const api = mockApi({ user: USER });
        await renderApp('/ideas');
        await screen.findByText('Nodos sin batería de prueba');
        await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
        await waitFor(() => expect(screen.queryByText('Nodos sin batería de prueba')).toBeNull());
        expect(api.calls).toContain('POST /api/auth/logout');
        expect(screen.getByRole('heading', { level: 2, name: 'Acceso con correo institucional' })).toBeTruthy();
    });

    it('a session that expired while the page was open sends the visitor back to the login', async () => {
        const api = mockApi({ user: USER });
        await renderApp('/ideas');
        await screen.findByText('Nodos sin batería de prueba');
        api.user = null;
        await userEvent.click(screen.getByRole('button', { name: 'Actualizar' }));
        await waitFor(() => expect(screen.queryByText('Nodos sin batería de prueba')).toBeNull());
        expect(screen.getByRole('heading', { level: 2, name: 'Acceso con correo institucional' })).toBeTruthy();
    });

    it('the main navigation links to the section', async () => {
        mockApi();
        await renderApp('/ideas');
        const nav = screen.getByRole('navigation', { name: 'Principal' });
        expect(within(nav).getByRole('link', { name: /Banco de ideas/ }).getAttribute('href')).toBe('/ideas');
    });
});
