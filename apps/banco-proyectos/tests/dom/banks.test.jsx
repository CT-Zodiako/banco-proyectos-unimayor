import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockDataFetch, renderApp } from './helpers.jsx';

const PATENTES = [
    { id: 'SBC-1', source: 'idea', area: 'SBC-IoT', familia: 'IoT y sistemas embebidos', titulo: 'Nodos sin batería de prueba', proteccion: 'Patente de invención', probabilidad: 'Alta', indice: 80, anterioridades: { resultados: 1200, exactas: 0, cercanas: [{ titulo: 'Sensor de prueba cercano', numero: 'US123B2', url: 'https://patents.google.com/patent/US123B2/en', fecha: '2019-05-01', titular: 'Empresa Ejemplo' }], busqueda: 'https://patents.google.com/?q=(sensor)' }, data: { Puntaje: 80, 'Qué se podría proteger': 'Un circuito secreto' }, estudio: { puntaje: 61.7, probabilidad: 'Media', confianza: 'Media', factor_exclusion: 1, exclusiones: { resultado: 'pasa_con_redaccion', motivos: ['Reivindicar el dispositivo, no el método (art. 20 d).'] }, scores: { N: 2, I: 2, A: 3, D: 2, M: 2 }, documentos: [{ numero: 'US999B2', titulo: 'Documento cercano de prueba', titular: 'Titular Z', anio: 2020, url: 'https://patents.google.com/patent/US999B2/en', codigo: 'Y', fuentes: ['Google Patents', 'The Lens'], reivindicaciones_leidas: true, relevancia: 'Divulga el sensor pero no la fuente.' }], reivindicaciones_analizadas: ['US999B2'], npl_relevante: [{ titulo: 'Artículo relacionado de prueba', doi: 'https://doi.org/10.1000/prueba', relevancia: 'Cubre parte del método.' }], cpc_verificadas: [{ codigo: 'G01D 21/00', descripcion: 'Medición de prueba', documento: 'US999B2' }], documento_mas_cercano: { numero: 'US999B2', por_que: 'Es el más parecido.' }, comparacion: [{ elemento: 'Sensor', estado: 'divulga', nota: 'US999B2 lo divulga.' }], problema_tecnico_objetivo: 'Operar sin batería.', analisis_nivel_inventivo: 'No sería obvio.', ficha: { reivindicacion_candidata: 'Un nodo que comprende A y B.', elementos: ['Elemento A'] }, consultas: [{ nivel: 1, fuente: 'Google Patents', consulta: 'battery free sensor', resultados: 120 }, { nivel: 2, fuente: 'The Lens', consulta: 'battery free sensor node', resultados: 80 }], cpc_candidatas: ['G01D 21/00'], riesgos: ['Riesgo de prueba'], recomendaciones: ['Leer las reivindicaciones'], limites: ['Evidencia: títulos y resúmenes'] }, contenido: { hardware_tabla: [{ componente: 'Placa de prueba X', categoria: 'Microcontrolador', funcion: 'Mide (1 unidad).' }], software_tabla: [{ herramienta: 'Plataforma de prueba Y', tipo: 'Plataforma / Servicio en la Nube', descripcion: 'Guarda los datos.' }], objetivos: ['🎯 Objetivo General: Medir sin batería.', '📌 Objetivos Específicos:', '• Montar el nodo.'], pasos: ['Diseño del nodo'], habilidades: ['Electrónica'] } },
    { id: 'proj_001', source: 'linea', area: 'SBC-IoT', familia: 'IoT y sistemas embebidos', titulo: 'Línea de monitoreo de prueba', proteccion: 'Modelo de utilidad', probabilidad: 'Media', indice: 60, data: { Puntaje: 60 } },
    { id: 'SBC-9', source: 'idea', area: 'SBC-IoT', familia: 'IoT y sistemas embebidos', titulo: 'Idea de baja prioridad de prueba', proteccion: 'Modelo de utilidad', probabilidad: 'Baja', indice: 30, data: { Puntaje: 30 } },
];
const USER = { uid: 'u1', email: 'ana@unimayor.edu.co', name: 'Ana Pérez', photo: null };
const as = (status) => { globalThis.__authState = { status, user: status === 'ready' ? USER : null }; };

afterEach(() => vi.restoreAllMocks());

describe('the private banks need an institutional account', () => {
    it.each([
        ['/proyectos', 'Proyectos de investigación'],
        ['/proyectos/comparar?ids=proj_001,proj_002', 'Proyectos de investigación'],
        ['/proyecto/proj_001', 'Proyectos de investigación'],
        ['/patentes', 'Proyectos de patentes'],
    ])('%s without a session only offers the institutional sign-in', async (url, title) => {
        as('anon');
        const signIn = vi.fn();
        globalThis.__signIn = signIn;
        const loadBank = vi.fn(() => Promise.resolve(PATENTES));
        globalThis.__loadBank = loadBank;
        await renderApp(url);
        expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: 'Ingresa con tu correo institucional' })).toBeTruthy();
        expect(screen.getByText(/se registra sola/)).toBeTruthy();
        await userEvent.click(screen.getByRole('button', { name: 'Continuar con Google' }));
        expect(signIn).toHaveBeenCalledTimes(1);
        expect(loadBank).not.toHaveBeenCalled();
        expect(screen.queryByText('Nodos sin batería de prueba')).toBeNull();
        expect(screen.queryByRole('searchbox')).toBeNull();
    });

    it('shows a neutral loading state, never the sign-in panel, while the session is being restored', async () => {
        as('loading');
        await renderApp('/patentes');
        expect((await within(screen.getByRole('main')).findByRole('status')).textContent).toMatch(/Cargando tu sesión/);
        expect(screen.queryByText('Ingresa con tu correo institucional')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Continuar con Google' })).toBeNull();
        expect(screen.queryByText('Acceso institucional')).toBeNull();
    });

    it('an account that is not @unimayor.edu.co gets a clear message', async () => {
        as('denied');
        await renderApp('/patentes');
        expect((await within(screen.getByRole('main')).findByRole('alert')).textContent).toMatch(/@unimayor\.edu\.co/);
        expect(screen.getByRole('button', { name: 'Continuar con Google' })).toBeTruthy();
    });

    it('a registration failure and a missing Firebase configuration are reported, never silently opened', async () => {
        as('error');
        const first = await renderApp('/patentes');
        expect((await within(screen.getByRole('main')).findByRole('alert')).textContent).toMatch(/No se pudo/);
        first.unmount();
        as('unconfigured');
        await renderApp('/patentes');
        expect((await within(screen.getByRole('main')).findByRole('alert')).textContent).toMatch(/no está configurado/);
        expect(screen.queryByRole('button', { name: 'Continuar con Google' })).toBeNull();
    });
});

describe('after registering', () => {
    it('/patentes lists the patent bank from Firestore, with search, filter and detail', async () => {
        as('ready');
        globalThis.__loadBank = vi.fn(() => Promise.resolve(PATENTES));
        await renderApp('/patentes');
        expect(await screen.findByText('Nodos sin batería de prueba')).toBeTruthy();
        expect(globalThis.__loadBank).toHaveBeenCalledWith('patentes');
        expect(screen.getByText('Línea de monitoreo de prueba')).toBeTruthy();
        await userEvent.type(screen.getByRole('searchbox', { name: /Buscar/ }), 'monitoreo');
        expect(screen.queryByText('Nodos sin batería de prueba')).toBeNull();
        await userEvent.clear(screen.getByRole('searchbox'));
        const card = screen.getByText('Nodos sin batería de prueba').closest('article');
        await userEvent.click(within(card).getByRole('link', { name: /Ver detalle/ }));
        expect(await screen.findByRole('heading', { level: 1, name: /Nodos sin batería de prueba/ })).toBeTruthy();
        expect(screen.getByText('Un circuito secreto')).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: /Estudio de patentabilidad/ })).toBeTruthy();
        expect(screen.getByText('61.7 / 100')).toBeTruthy();
        expect(screen.getByText('Pasa con redacción cuidadosa')).toBeTruthy();
        expect(screen.getByRole('link', { name: /US999B2/ }).getAttribute('href')).toBe('https://patents.google.com/patent/US999B2/en');
        expect(screen.getByText('Y')).toBeTruthy();
        expect(screen.getByText('Reivindicaciones leídas')).toBeTruthy();
        expect(screen.getByText(/Fuentes consultadas:/).parentElement.textContent).toMatch(/Google Patents · The Lens/);
        expect(screen.getByRole('link', { name: /Artículo relacionado de prueba/ }).getAttribute('href')).toBe('https://doi.org/10.1000/prueba');
        expect(screen.getByText(/G01D 21\/00 — Medición de prueba \(US999B2\)/)).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: /Hardware necesario/ })).toBeTruthy();
        expect(screen.getByText('Placa de prueba X')).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: /Software y plataformas/ })).toBeTruthy();
        expect(screen.getByText('Plataforma de prueba Y')).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: /Objetivos/ })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: /Búsqueda de anterioridades/ })).toBeTruthy();
        expect(screen.getByText('Sensor de prueba cercano')).toBeTruthy();
        expect(screen.getByText(/Empresa Ejemplo · 2019/)).toBeTruthy();
        expect(screen.getByRole('link', { name: /US123B2/ }).getAttribute('href')).toBe('https://patents.google.com/patent/US123B2/en');
        expect(screen.getByRole('link', { name: /búsqueda completa en Google Patents/ }).getAttribute('target')).toBe('_blank');
        expect(screen.getByText(/Ninguna patente usa literalmente/)).toBeTruthy();
        await userEvent.click(screen.getByRole('link', { name: /Volver a la lista/ }));
        expect(await screen.findByText('Línea de monitoreo de prueba')).toBeTruthy();
    });

    it('/patentes lists every selected project, most probable first, and filters by probability', async () => {
        as('ready');
        globalThis.__loadBank = () => Promise.resolve(PATENTES);
        await renderApp('/patentes');
        expect(await screen.findByText('Nodos sin batería de prueba')).toBeTruthy();
        expect(screen.getByText('Idea de baja prioridad de prueba')).toBeTruthy();
        const titles = screen.getAllByRole('article').map((card) => within(card).getByRole('heading', { level: 3 }).textContent);
        expect(titles).toEqual(['Nodos sin batería de prueba', 'Línea de monitoreo de prueba', 'Idea de baja prioridad de prueba']);
        await userEvent.click(screen.getByRole('button', { name: /^Baja/ }));
        expect(screen.queryByText('Nodos sin batería de prueba')).toBeNull();
        expect(screen.getByText('Idea de baja prioridad de prueba')).toBeTruthy();
    });

    it('shows who is signed in and signs out', async () => {
        as('ready');
        const signOut = vi.fn();
        globalThis.__signOut = signOut;
        globalThis.__loadBank = () => Promise.resolve(PATENTES);
        await renderApp('/patentes');
        expect(await screen.findByText(/ana@unimayor\.edu\.co/)).toBeTruthy();
        await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
        expect(signOut).toHaveBeenCalledTimes(1);
    });

    it('a failed read of the bank is reported with a retry', async () => {
        as('ready');
        const load = vi.fn().mockRejectedValueOnce(new Error('permission-denied')).mockResolvedValue(PATENTES);
        globalThis.__loadBank = load;
        await renderApp('/patentes');
        expect((await within(screen.getByRole('main')).findByRole('alert')).textContent).toMatch(/No se pudieron cargar/);
        await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
        expect(await screen.findByText('Nodos sin batería de prueba')).toBeTruthy();
    });

    it('/proyectos still shows the catalog, now with the account bar', async () => {
        as('ready');
        await renderApp('/proyectos');
        expect(await screen.findByRole('heading', { level: 1, name: /proyectos/i })).toBeTruthy();
        expect(screen.getByText(/ana@unimayor\.edu\.co/)).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeTruthy();
    });
});

describe('Home, «Acerca» and «Contacto» stay public', () => {
    it.each([['/acerca', /sobre/i], ['/contacto', /contacto/i]])('%s opens without a session', async (url, heading) => {
        as('anon');
        mockDataFetch();
        await renderApp(url);
        expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeTruthy();
        expect(screen.queryByText('Ingresa con tu correo institucional')).toBeNull();
    });

    it('the main navigation names the two banks', async () => {
        as('anon');
        mockDataFetch();
        await renderApp('/acerca');
        const nav = screen.getByRole('navigation', { name: 'Principal' });
        expect(within(nav).getByRole('link', { name: 'Proyectos de investigación' }).getAttribute('href')).toBe('/proyectos');
        expect(within(nav).getByRole('link', { name: 'Proyectos de patentes' }).getAttribute('href')).toBe('/patentes');
        expect(within(nav).queryByRole('link', { name: /Banco de ideas/ })).toBeNull();
    });
});

describe('the tools need an institutional account too', () => {
    it.each([
        ['/eventos', 'Eventos académicos'],
        ['/donde-publicar', 'Dónde publicar'],
        ['/oportunidades', 'Mis oportunidades'],
    ])('%s without a session only offers the institutional sign-in', async (url, title) => {
        as('anon');
        const signIn = vi.fn();
        globalThis.__signIn = signIn;
        const net = mockDataFetch();
        await renderApp(url);
        expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: 'Ingresa con tu correo institucional' })).toBeTruthy();
        await userEvent.click(screen.getByRole('button', { name: 'Continuar con Google' }));
        expect(signIn).toHaveBeenCalledTimes(1);
        expect(net.requests.filter((path) => /eventos\.json|publicar-/.test(path))).toEqual([]);
    });

    it('the patent catalog offers the extra filters and applies them', async () => {
        as('ready');
        mockDataFetch();
        await renderApp('/patentes?riesgo=Alto');
        const filters = await screen.findByRole('complementary', { name: 'Filtros' });
        for (const title of ['Familia', 'Nivel', 'Sector', 'Riesgo', 'Duración']) {
            expect(within(filters).getByRole('heading', { level: 3, name: title })).toBeTruthy();
        }
        expect(within(filters).getByRole('button', { name: /^Alto/ }).getAttribute('aria-pressed')).toBe('true');
    });

    it('the sign-in panel explains a popup that closed before finishing', async () => {
        globalThis.__authState = { status: 'anon', user: null, notice: 'popup-closed', code: 'auth/popup-closed-by-user' };
        mockDataFetch();
        await renderApp('/patentes');
        expect(await screen.findByText(/La ventana de Google se cerró antes de terminar el ingreso/)).toBeTruthy();
        expect(screen.getByText(/auth\/popup-closed-by-user/)).toBeTruthy();
    });

    it('with a session the event finder opens', async () => {
        as('ready');
        mockDataFetch();
        await renderApp('/eventos');
        expect(await screen.findByRole('heading', { level: 1, name: /eventos/i })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Continuar con Google' })).toBeNull();
    });

    it('the global search without a session only offers the sign-in and downloads nothing', async () => {
        as('anon');
        const signIn = vi.fn();
        globalThis.__signIn = signIn;
        mockDataFetch();
        await renderApp('/acerca');
        await userEvent.click(screen.getByRole('button', { name: 'Buscar en todo el sitio' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Ingresa para buscar')).toBeTruthy();
        expect(within(dialog).queryByRole('combobox')).toBeNull();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Ingresar con Google' }));
        expect(signIn).toHaveBeenCalledTimes(1);
    });
});

describe('the projects are private: public pages never ask for them without a session', () => {
    it('Home without a session shows a sign-in invitation instead of the figures and never reads the projects', async () => {
        as('anon');
        const readDoc = vi.fn(() => Promise.resolve(null));
        const readCollection = vi.fn(() => Promise.resolve([]));
        globalThis.__readDoc = readDoc;
        globalThis.__readCollection = readCollection;
        await renderApp('/', { preloadProjects: false });
        expect(await screen.findByRole('link', { name: /ingresa con tu correo @unimayor\.edu\.co/ })).toBeTruthy();
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(readDoc).not.toHaveBeenCalled();
        expect(readCollection).not.toHaveBeenCalled();
    });

    it('Home with a session still shows the figures read from the private projects', async () => {
        as('ready');
        await renderApp('/');
        expect(await screen.findByText('El banco en cifras')).toBeTruthy();
        await waitFor(() => expect(screen.queryByRole('link', { name: /ingresa con tu correo/ })).toBeNull());
        await waitFor(() => expect(document.body.textContent).toMatch(/286/));
    });

    it('the global search without a session does not read the projects', async () => {
        as('anon');
        mockDataFetch();
        const readDoc = vi.fn(() => Promise.resolve(null));
        globalThis.__readDoc = readDoc;
        await renderApp('/eventos', { preloadProjects: false });
        await userEvent.click(await screen.findByRole('button', { name: /Buscar en todo el sitio/ }));
        await screen.findByRole('dialog');
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(readDoc).not.toHaveBeenCalled();
    });
});

describe('the finders keep working without the private projects', () => {
    // The public JSON no longer carries `projects`: the finders get them from Firestore for a signed-in user, nobody else.
    const withoutProjects = (path, response) => ({ ...response, json: async () => ({ ...(await response.json()), projects: [] }) });

    it('/eventos with a session gets the projects from the private finder documents', async () => {
        as('ready');
        globalThis.__hint = true;
        globalThis.__readDoc = async (collection, id) => ({
            finder_manifest: { eventos: ['finder_eventos_01'] },
            finder_eventos_01: { items: [{ id: 'proj_900', title: 'Proyecto privado de prueba', emoji: '🔬', area: 'SBC-IoT', level: 'Intermedio', topics: ['iot'], keywords: ['iot'] }] },
        }[id] ?? null);
        mockDataFetch(withoutProjects);
        await renderApp('/eventos', { preloadProjects: false });
        const select = await screen.findByLabelText('Proyecto');
        expect(within(select).getByRole('option', { name: 'Proyecto privado de prueba' })).toBeTruthy();
    });
});
