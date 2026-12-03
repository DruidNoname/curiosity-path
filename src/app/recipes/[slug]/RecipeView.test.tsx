import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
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
        ] } },
    }),
}));

it('после закрытия формы показывает статус до появления новых количеств', async () => {
    window.history.replaceState(null, '', '/recipes/test?source=book');
    let finishNavigation!: () => void;
    const navigation = new Promise<void>(resolve => { finishNavigation = resolve; });
    mockReplace.mockImplementation((url: string) => {
        React.startTransition(async () => {
            await navigation;
            window.history.replaceState(null, '', url);
        });
    });

    render(<RecipeView slug="test" />);
    const ingredients = screen.getByRole('region', { name: 'Ингредиенты' });
    const bounds = ingredients.getBoundingClientRect();
    jest.spyOn(ingredients, 'getBoundingClientRect').mockReturnValue({ ...bounds, height: 236.5 });
    expect(screen.getByText('Мука: 100 гр.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Пропорция по ингредиенту' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '150' } });
    const submit = screen.getByRole('button', { name: 'Пересчитать количество ингредиентов' });
    fireEvent.click(submit);

    expect(submit).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ингредиенты:' })).toBeVisible();
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Пересчёт ингредиентов');
    expect(status).toHaveStyle({ marginBottom: '50px' });
    expect(ingredients).toHaveStyle({ height: '236.5px' });
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(mockReplace).toHaveBeenCalledWith('/recipes/test?source=book&multiplier=1.5', { scroll: false });

    await act(async () => { finishNavigation(); });
    expect(screen.getByText('Мука: 150 гр.')).toBeVisible();
    expect(screen.getByText('Вода: 60 мл.')).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(ingredients.style.height).toBe('');
});
