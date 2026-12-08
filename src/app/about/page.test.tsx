import React from 'react';
import { render, screen } from '@testing-library/react';

import About from './page';

jest.mock('next/navigation', () => ({
    useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));

describe('Страница «О проекте и об авторе»', () => {
    it('показывает технические подробности в закрытом нативном спойлере, сохраняя порядок абзацев и ссылку', () => {
        render(<About />);

        const summary = screen.getByText('Немного технических подробностей');
        const details = summary.closest('details') as HTMLDetailsElement;
        expect(details).toBeInTheDocument();
        expect(summary.tagName).toBe('SUMMARY');
        expect(details.querySelector('summary')).toBe(summary);
        expect(details).not.toHaveAttribute('open');

        const intro = details.previousElementSibling as HTMLElement;
        expect(intro).toHaveTextContent(/^Этот проект продуман/);
        expect(details.nextElementSibling).toHaveTextContent(/^Кроме постов блога/);

        const introHighlights = Array.from(intro.querySelectorAll('b'));
        expect(introHighlights).toHaveLength(3);
        expect(introHighlights[0]).toHaveTextContent(/^React\s+19$/);
        expect(introHighlights[1]).toHaveTextContent(/^Next\.js\s+16$/);
        expect(introHighlights[2]).toHaveTextContent(/^TypeScript$/);

        const paragraphs = Array.from(details.querySelectorAll('p'));
        expect(paragraphs).toHaveLength(2);
        expect(paragraphs[0]).toHaveTextContent(/^Интерфейс/);
        expect(paragraphs[1]).toHaveTextContent(/^С\s+инструментами разработки/);

        const toolHighlights = Array.from(paragraphs[1].querySelectorAll('b'));
        expect(toolHighlights).toHaveLength(2);
        expect(toolHighlights[0]).toHaveTextContent(/^Claude\s+Code$/);
        expect(toolHighlights[1]).toHaveTextContent(/^Codex$/);

        const breatherLink = details.querySelector('a[href="/breather"]');
        expect(breatherLink).toHaveTextContent('«Бризере»');
    });
});
