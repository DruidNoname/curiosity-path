import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import About from './page';

jest.mock('next/navigation', () => ({
    useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));

describe('Страница «О проекте и об авторе»', () => {
    const getSpoilers = () => {
        const stackSummary = screen.getByText('Технический стек');
        const aiSummary = screen.getByText('AI-инструменты разработки');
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
        expect(stack.children).toHaveLength(2);
        expect(stack.lastElementChild).toBe(stackParagraphs[0]);
        expect(stackParagraphs[0].textContent?.replace(/\s+/g, ' ').trim()).toBe(
            'Интерфейс — на MUI, данные ходят через TanStack Query из REST API WordPress (и чуть-чуть через GraphQL), прибывшие тексты проходят через собственную санитизацию. Тестирование в основном на Jest. Из интересных ходов — звук в «Бризере» синтезируется прямо в браузере через Web Audio API. Клиентская часть лежит на next-овской же облачной платформе Vercel. Серверная — собрана из дипсика и палок на headless-WordPress.',
        );

        const stackHighlights = Array.from(stackParagraphs[0].querySelectorAll('b'));
        expect(stackHighlights.map((item) => item.textContent?.replace(/\s+/g, ' '))).toEqual([
            'MUI',
            'TanStack Query',
            'Jest',
            'Web Audio API',
            'Vercel',
        ]);

        const aiParagraphs = Array.from(ai.querySelectorAll('p'));
        expect(aiParagraphs).toHaveLength(1);
        expect(aiParagraphs[0]).toHaveTextContent(/^С\s+инструментами разработки/);
        expect(ai.children).toHaveLength(2);
        expect(ai.lastElementChild).toBe(aiParagraphs[0]);
        expect(aiParagraphs[0].textContent?.replace(/\s+/g, ' ').trim()).toBe(
            'С инструментами разработки за время жизни проекта тоже случилась некоторая эволюция. Сначала у меня в консоли IDE жил и властвовал Claude Code, потом его сменил Codex, а теперь там уже целая оркестрация AI-агентов. От одного собеседника в консоли — к целому коллективу, работу которого приходится дирижировать.',
        );

        const toolHighlights = Array.from(aiParagraphs[0].querySelectorAll('b'));
        expect(toolHighlights).toHaveLength(2);
        expect(toolHighlights[0]).toHaveTextContent(/^Claude\s+Code$/);
        expect(toolHighlights[1]).toHaveTextContent(/^Codex$/);

        const breatherLink = stack.querySelector('a[href="/breather"]');
        expect(breatherLink).toHaveTextContent('«Бризере»');

        expect(stack.querySelectorAll('[aria-hidden="true"]')).toHaveLength(0);
        expect(ai.querySelectorAll('[aria-hidden="true"]')).toHaveLength(0);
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
