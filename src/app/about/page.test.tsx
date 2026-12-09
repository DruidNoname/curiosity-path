import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import About from './page';

jest.mock('next/navigation', () => ({
    useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));

describe('Страница «О проекте и об авторе»', () => {
    const getSpoilers = () => {
        const stackSummary = screen.getByText('Технические подробности стека');
        const aiSummary = screen.getByText('Технические подробности AI-разработки');
        return {
            stackSummary,
            aiSummary,
            stack: stackSummary.closest('details') as HTMLDetailsElement,
            ai: aiSummary.closest('details') as HTMLDetailsElement,
        };
    };

    it('показывает два соседних нативных спойлера, сохраняя абзацы, акценты и ссылку', () => {
        render(<About />);

        const { stackSummary, aiSummary, stack, ai } = getSpoilers();
        expect(stack).toBeInTheDocument();
        expect(ai).toBeInTheDocument();
        expect(stack).not.toBe(ai);
        expect(stackSummary.tagName).toBe('SUMMARY');
        expect(aiSummary.tagName).toBe('SUMMARY');
        expect(stack.querySelector('summary')).toBe(stackSummary);
        expect(ai.querySelector('summary')).toBe(aiSummary);
        expect(stack.nextElementSibling).toBe(ai);
        expect(ai.previousElementSibling).toBe(stack);

        const intro = stack.previousElementSibling as HTMLElement;
        expect(intro).toHaveTextContent(/^Этот проект продуман/);
        expect(ai.nextElementSibling).toHaveTextContent(/^Кроме постов блога/);

        const introHighlights = Array.from(intro.querySelectorAll('b'));
        expect(introHighlights).toHaveLength(3);
        expect(introHighlights[0]).toHaveTextContent(/^React\s+19$/);
        expect(introHighlights[1]).toHaveTextContent(/^Next\.js\s+16$/);
        expect(introHighlights[2]).toHaveTextContent(/^TypeScript$/);

        const stackParagraphs = Array.from(stack.querySelectorAll('p'));
        expect(stackParagraphs).toHaveLength(1);
        expect(stackParagraphs[0]).toHaveTextContent(/^Интерфейс/);

        const aiParagraphs = Array.from(ai.querySelectorAll('p'));
        expect(aiParagraphs).toHaveLength(1);
        expect(aiParagraphs[0]).toHaveTextContent(/^С\s+инструментами разработки/);

        const toolHighlights = Array.from(aiParagraphs[0].querySelectorAll('b'));
        expect(toolHighlights).toHaveLength(2);
        expect(toolHighlights[0]).toHaveTextContent(/^Claude\s+Code$/);
        expect(toolHighlights[1]).toHaveTextContent(/^Codex$/);

        const breatherLink = stack.querySelector('a[href="/breather"]');
        expect(breatherLink).toHaveTextContent('«Бризере»');

        expect(stack.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
        expect(ai.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
    });

    it('по умолчанию держит оба спойлера закрытыми', () => {
        render(<About />);

        const { stack, ai } = getSpoilers();
        expect(stack).not.toHaveAttribute('open');
        expect(ai).not.toHaveAttribute('open');
    });

    it.each([
        ['оба закрыты', false, false],
        ['открыт только стек', true, false],
        ['открыт только AI-разработка', false, true],
        ['оба открыты', true, true],
    ])('%s: спойлеры переключаются независимо', (_name, openStack, openAi) => {
        render(<About />);

        const { stackSummary, aiSummary, stack, ai } = getSpoilers();
        if (openStack) fireEvent.click(stackSummary);
        if (openAi) fireEvent.click(aiSummary);

        expect(stack.open).toBe(openStack);
        expect(ai.open).toBe(openAi);
    });

    it('оба открыты: повторные клики сворачивают каждый спойлер, не меняя состояние соседа', () => {
        render(<About />);

        const { stackSummary, aiSummary, stack, ai } = getSpoilers();
        fireEvent.click(stackSummary);
        fireEvent.click(aiSummary);
        expect(stack.open).toBe(true);
        expect(ai.open).toBe(true);

        fireEvent.click(stackSummary);
        expect(stack.open).toBe(false);
        expect(ai.open).toBe(true);

        fireEvent.click(stackSummary);
        expect(stack.open).toBe(true);
        expect(ai.open).toBe(true);

        fireEvent.click(aiSummary);
        expect(stack.open).toBe(true);
        expect(ai.open).toBe(false);

        fireEvent.click(aiSummary);
        expect(stack.open).toBe(true);
        expect(ai.open).toBe(true);
    });
});
