import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import ArticlesCard from '../../src/components/ArticlesCard.jsx';

const ARTICLES = [
    { titulo: 'Primer artículo de prueba', autores: 'A. Pérez et al.', revista: 'Revista Uno', anio: 2021, url: 'https://doi.org/10.1000/uno' },
    { titulo: 'Segundo artículo de prueba', autores: 'B. Gómez', revista: 'Revista Dos', anio: 2019, url: 'https://doi.org/10.1000/dos' },
    { titulo: 'Tercer artículo de prueba', anio: 2023, url: 'https://doi.org/10.1000/tres' },
];

describe('ArticlesCard', () => {
    it('lists the articles, each title linking straight to the article in a new tab', () => {
        render(<ArticlesCard articles={ARTICLES} />);
        const section = screen.getByRole('region', { name: 'Artículos asociados' });
        const links = within(section).getAllByRole('link');
        expect(links).toHaveLength(3);
        expect(links[0].getAttribute('href')).toBe('https://doi.org/10.1000/uno');
        expect(links[0].getAttribute('target')).toBe('_blank');
        expect(links[0].getAttribute('rel')).toContain('noopener');
        expect(within(section).getByText('A. Pérez et al. · Revista Uno · 2021')).toBeTruthy();
    });

    it('renders nothing without articles, and never a link that is not https', () => {
        const { container, rerender } = render(<ArticlesCard articles={[]} />);
        expect(container.innerHTML).toBe('');
        rerender(<ArticlesCard articles={[{ titulo: 'Malo', url: 'javascript:alert(1)' }, { titulo: 'Sin enlace' }]} />);
        expect(container.innerHTML).toBe('');
        rerender(<ArticlesCard />);
        expect(container.innerHTML).toBe('');
    });
});
