// T1 of odd/tasks/version-e-iconos.md (S3): a discreet «vX.Y.Z» in the footer of every page, linking to the GitHub Release of that
// version. The deploy injects the version at build time (APP_VERSION, see vite.config.js); a build without it is «dev», with no link.
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockDataFetch, renderApp } from './helpers.jsx';

const footer = () => screen.getByRole('contentinfo');

afterEach(() => vi.unstubAllEnvs());

describe('version in the footer', () => {
    it.each(['/', '/acerca', '/contacto', '/ruta-que-no-existe', '/proyectos'])('%s shows «v1.0.0» linking to its Release, in a new tab', async (url) => {
        vi.stubEnv('APP_VERSION', '1.0.0');
        mockDataFetch();
        await renderApp(url);
        const link = within(footer()).getByRole('link', { name: 'v1.0.0 (novedades de la versión, se abre en otra pestaña)' });
        expect(link.getAttribute('href')).toBe('https://github.com/CT-Zodiako/banco-proyectos-unimayor/releases/tag/v1.0.0');
        expect(link.getAttribute('target')).toBe('_blank');
        expect(link.getAttribute('rel')).toBe('noopener noreferrer');
        expect(link.textContent).toMatch(/^v1\.0\.0/);
    });

    it('a later version links to its own Release', async () => {
        vi.stubEnv('APP_VERSION', '1.1.0');
        mockDataFetch();
        await renderApp('/');
        const link = within(footer()).getByRole('link', { name: /^v1\.1\.0 \(novedades/ });
        expect(link.getAttribute('href')).toBe('https://github.com/CT-Zodiako/banco-proyectos-unimayor/releases/tag/v1.1.0');
    });

    it.each([undefined, '', 'main', '1.0', 'v1.0.0'])('a build without a release version (%s) says «dev» and links nowhere', async (value) => {
        if (value !== undefined) vi.stubEnv('APP_VERSION', value);
        mockDataFetch();
        await renderApp('/');
        expect(within(footer()).getByText('dev')).toBeTruthy();
        expect(within(footer()).queryByRole('link', { name: /novedades/ })).toBeNull();
        expect(footer().querySelector('a[href*="/releases/"]')).toBeNull();
    });
});
