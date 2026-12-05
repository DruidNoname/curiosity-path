import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import RecipeView from './RecipeView';

const mockReplace = jest.fn();
jest.mock('next/navigation', () => ({
    useRouter: () => ({ replace: mockReplace }),
    usePathname: () => window.location.pathname,
    useSearchParams: () => new URLSearchParams(window.location.search),
}));
jest.mock('@/features/recipes/hooks', () => ({
    useRecipeBySlug: () => ({
        isLoading: false,
        data: { recipe: { name: 'Тесто', ingredients_flat: [
            { uid: 1, name: 'Мука', amount: 100, unit: 'g' },
            { uid: 2, name: 'Вода', amount: 40, unit: 'ml' },
            { uid: 3, name: 'Соль', amount: 5, unit: 'g' },
            { uid: 4, name: 'Сахар', amount: 10, unit: 'g' },
            { uid: 5, name: 'Дрожжи', amount: 7, unit: 'g' },
            { uid: 6, name: 'Масло', amount: 20, unit: 'ml' },
            { uid: 7, name: 'Молоко', amount: 60, unit: 'ml' },
            { uid: 8, name: 'Сметана', amount: 30, unit: 'g' },
            { uid: 9, name: 'Мёд', amount: 15, unit: 'g' },
            { uid: 10, name: 'Изюм', amount: 25, unit: 'g' },
        ] } },
    }),
}));

const createMatchMedia = (query: string) => ({
    matches: query.includes('max-width'),
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
});

type ViewportListener = (event: Event) => void;

const viewportListeners = new Map<string, Set<ViewportListener>>();
const matchMediaMock = jest.fn();

const visualViewportMock = {
    height: 500,
    offsetTop: 0,
    addEventListener: jest.fn((type: string, listener: ViewportListener) => {
        const listeners = viewportListeners.get(type) ?? new Set<ViewportListener>();
        listeners.add(listener);
        viewportListeners.set(type, listeners);
    }),
    removeEventListener: jest.fn((type: string, listener: ViewportListener) => {
        viewportListeners.get(type)?.delete(listener);
    }),
};

const emitViewportEvent = (type: 'resize' | 'scroll') => {
    viewportListeners.get(type)?.forEach(listener => listener(new Event(type)));
};

const openDialog = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Пропорция по ингредиенту' }));
    return screen.findByRole('dialog', { name: 'Пропорция по ингредиенту' });
};

beforeAll(() => {
    Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: matchMediaMock,
    });
});

beforeEach(() => {
    mockReplace.mockReset();
    matchMediaMock.mockReset();
    matchMediaMock.mockImplementation(createMatchMedia);
    window.history.replaceState(null, '', '/recipes/test');

    viewportListeners.clear();
    visualViewportMock.height = 500;
    visualViewportMock.offsetTop = 0;
    visualViewportMock.addEventListener.mockClear();
    visualViewportMock.removeEventListener.mockClear();
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: visualViewportMock });
});

it('на мобильном показывает компактные множители и открывает доступный диалог пропорции', async () => {
    render(<RecipeView slug="test" />);

    const ingredients = screen.getByRole('region', { name: 'Ингредиенты' });
    expect(within(ingredients).getByRole('heading', { name: 'Ингредиенты:' })).toBeVisible();
    ['×0.5', '×1', '×2', '×3'].forEach(label => {
        expect(screen.getByRole('button', { name: label })).toBeVisible();
    });

    fireEvent.click(screen.getByRole('button', { name: '×2' }));
    expect(mockReplace).toHaveBeenCalledWith('/recipes/test?multiplier=2', { scroll: false });

    const trigger = screen.getByRole('button', { name: 'Пропорция по ингредиенту' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');

    // Калькулятор идёт после измеряемой секции со списком, но перед разделителем.
    const ingredientsList = within(ingredients).getByRole('list');
    expect(ingredients).not.toContainElement(trigger);
    expect(ingredientsList.compareDocumentPosition(trigger) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const dividers = screen.getAllByRole('separator');
    const dashedDivider = dividers[dividers.length - 1];
    expect(trigger.compareDocumentPosition(dashedDivider) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: 'Пропорция по ингредиенту' });
    const amount = within(dialog).getByRole('textbox', { name: 'Количество ингредиента' });
    expect(within(dialog).getByRole('combobox', { name: 'Ингредиент' })).toBeVisible();
    expect(amount).toHaveValue('100');

    const combobox = within(dialog).getByRole('combobox', { name: 'Ингредиент' });
    fireEvent.keyDown(combobox, { key: 'ArrowDown', code: 'ArrowDown' });
    fireEvent.click(within(dialog).getByText('Вода'));
    expect(amount).toHaveValue('40');

    fireEvent.change(amount, { target: { value: '60' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Пересчитать количество ингредиентов' }));

    expect(mockReplace).toHaveBeenLastCalledWith('/recipes/test?multiplier=1.5', { scroll: false });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

it('в уменьшенном visualViewport выбирает последний ингредиент длинного списка', async () => {
    render(<RecipeView slug="test" />);
    const dialog = await openDialog();

    act(() => {
        visualViewportMock.height = 260;
        visualViewportMock.offsetTop = 20;
        emitViewportEvent('resize');
    });
    await waitFor(() => expect(dialog).toHaveStyle({ height: '260px', bottom: '520px' }));

    const combobox = within(dialog).getByRole('combobox', { name: 'Ингредиент' });
    fireEvent.keyDown(combobox, { key: 'ArrowDown', code: 'ArrowDown' });

    const listbox = within(dialog).getByRole('listbox');
    let scrollContainer = listbox.parentElement;
    while (scrollContainer && scrollContainer !== dialog && getComputedStyle(scrollContainer).overflowY !== 'auto') {
        scrollContainer = scrollContainer.parentElement;
    }

    // Меню без портала остаётся внутри прокручиваемой части диалога, а react-select
    // получает absolute-меню и non-static scroll parent. Это проверка DOM/CSS, не геометрии.
    expect(scrollContainer).not.toBeNull();
    expect(scrollContainer).not.toBe(dialog);
    expect(scrollContainer).toContainElement(listbox);
    expect(getComputedStyle(scrollContainer as HTMLElement).position).toBe('relative');
    expect(getComputedStyle(listbox.parentElement as HTMLElement).position).toBe('absolute');

    fireEvent.click(within(listbox).getByText('Изюм'));
    const amount = within(dialog).getByRole('textbox', { name: 'Количество ингредиента' });
    expect(amount).toHaveValue('25');

    fireEvent.change(amount, { target: { value: '50' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Пересчитать количество ингредиентов' }));

    expect(mockReplace).toHaveBeenLastCalledWith('/recipes/test?multiplier=2', { scroll: false });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

it('следит за visual viewport, сохраняет выбор и закрывается явной кнопкой', async () => {
    render(<RecipeView slug="test" />);
    expect(visualViewportMock.addEventListener).not.toHaveBeenCalled();
    const dialog = await openDialog();

    await waitFor(() => expect(dialog).toHaveStyle({ height: '500px', bottom: '300px' }));
    expect(visualViewportMock.addEventListener).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(visualViewportMock.addEventListener).toHaveBeenCalledWith('scroll', expect.any(Function));

    const combobox = within(dialog).getByRole('combobox', { name: 'Ингредиент' });
    fireEvent.keyDown(combobox, { key: 'ArrowDown', code: 'ArrowDown' });
    fireEvent.click(within(dialog).getByText('Вода'));
    const amount = within(dialog).getByRole('textbox', { name: 'Количество ингредиента' });
    expect(amount).toHaveValue('40');

    act(() => {
        visualViewportMock.height = 400;
        emitViewportEvent('resize');
    });
    await waitFor(() => expect(dialog).toHaveStyle({ height: '400px', bottom: '400px' }));
    expect(amount).toHaveValue('40');

    act(() => {
        visualViewportMock.offsetTop = 50;
        emitViewportEvent('scroll');
    });
    await waitFor(() => expect(dialog).toHaveStyle({ height: '400px', bottom: '350px' }));

    // При низком визуальном вьюпорте содержимое диалога скроллится, поэтому
    // поле и submit остаются достижимыми, а не обрезаются высотой.
    const submit = within(dialog).getByRole('button', { name: 'Пересчитать количество ингредиентов' });
    let scrollable: HTMLElement | null = submit.parentElement;
    while (scrollable && scrollable !== dialog && getComputedStyle(scrollable).overflowY !== 'auto') {
        scrollable = scrollable.parentElement;
    }
    expect(scrollable).not.toBeNull();
    expect(scrollable).not.toBe(dialog);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрыть' }));
    // Slide exit ещё держит Paper в DOM: прежняя высота и нижняя граница
    // не должны сбрасываться до окончания анимации.
    expect(dialog).toHaveStyle({ height: '400px', bottom: '350px' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(visualViewportMock.removeEventListener).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(visualViewportMock.removeEventListener).toHaveBeenCalledWith('scroll', expect.any(Function));
});

it('без visualViewport оставляет CSS-fallback и открывает диалог', async () => {
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined });

    render(<RecipeView slug="test" />);
    const dialog = await openDialog();

    expect(dialog.style.height).toBe('');
    expect(dialog.style.bottom).toBe('');
    expect(within(dialog).getByRole('button', { name: 'Пересчитать количество ингредиентов' })).toBeVisible();
});

it('не подписывается на visualViewport в десктопной форме', async () => {
    matchMediaMock.mockImplementation((query: string) => ({
        ...createMatchMedia(query),
        matches: false,
    }));

    render(<RecipeView slug="test" />);
    fireEvent.click(screen.getByRole('button', { name: 'Пропорция по ингредиенту' }));

    expect(screen.getByRole('textbox', { name: 'Количество ингредиента' })).toBeVisible();
    expect(visualViewportMock.addEventListener).not.toHaveBeenCalled();
});
