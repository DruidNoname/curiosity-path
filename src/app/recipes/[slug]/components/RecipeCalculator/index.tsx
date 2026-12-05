import React from "react";
import { Box, Button, Dialog, IconButton, Paper, Slide, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { Ingredient } from "@/features/recipes/types";
import { RecipeCalcButtons } from "../RecipeCalcButtons";
import { ProportionByIngredientForm } from "../ProportionByIngredientForm";

interface RecipeCalculatorProps {
    ingredients: Ingredient[];
    setMultiplier: (value: number) => void;
    disabled: boolean;
    variant?: 'default' | 'mobile';
}

const SlideUp = React.forwardRef<unknown, React.ComponentProps<typeof Slide>>(function SlideUp(props, ref) {
    return <Slide ref={ref} {...props} direction="up" />;
});

SlideUp.displayName = 'SlideUp';

type VisualViewportFrame = {
    height: number;
    bottom: number;
};

// visualViewport меняется при открытии экранной клавиатуры, а layout viewport
// (на iOS) остаётся прежним. Снимок — строка, чтобы useSyncExternalStore
// получал стабильное значение между вызовами.
const readVisualViewportSnapshot = (): string | null => {
    if (typeof window === 'undefined' || !window.visualViewport) return null;
    const viewport = window.visualViewport;
    const height = Math.round(viewport.height);
    const bottom = Math.max(0, Math.round(window.innerHeight - viewport.offsetTop - viewport.height));
    return `${height}:${bottom}`;
};

const useVisualViewportFrame = (
    readEnabled: boolean,
    subscribeEnabled: boolean
): VisualViewportFrame | null => {
    const subscribe = React.useCallback((onStoreChange: () => void) => {
        if (!subscribeEnabled) return () => {};
        const viewport = typeof window === 'undefined' ? null : window.visualViewport;
        if (!viewport) return () => {};
        viewport.addEventListener('resize', onStoreChange);
        viewport.addEventListener('scroll', onStoreChange);
        return () => {
            viewport.removeEventListener('resize', onStoreChange);
            viewport.removeEventListener('scroll', onStoreChange);
        };
    }, [subscribeEnabled]);

    const getSnapshot = React.useCallback(
        () => readEnabled ? readVisualViewportSnapshot() : null,
        [readEnabled]
    );
    const snapshot = React.useSyncExternalStore(subscribe, getSnapshot, () => null);

    return React.useMemo(() => {
        if (!snapshot) return null;
        const [height, bottom] = snapshot.split(':').map(Number);
        return { height, bottom };
    }, [snapshot]);
};

const RecipeCalculator: React.FC<RecipeCalculatorProps> = ({ ingredients, setMultiplier, disabled, variant = 'default' }) => {
    const [open, setOpen] = React.useState(false);
    const titleId = React.useId();
    const descriptionId = React.useId();
    // Чтение нужно и во время Slide exit, когда open уже false, а Paper ещё
    // в DOM. Подписка — только пока диалог открыт.
    const viewportFrame = useVisualViewportFrame(variant === 'mobile', variant === 'mobile' && open);

    const handleFocusCapture = (event: React.FocusEvent<HTMLDivElement>) => {
        const target = event.target as HTMLElement;
        if (typeof target.scrollIntoView === 'function') {
            target.scrollIntoView({ block: 'nearest' });
        }
    };

    if (variant === 'mobile') {
        return (
            <Box sx={{ mb: 2 }}>
                <RecipeCalcButtons compact setMultiplier={setMultiplier} disabled={disabled} />
                <Button
                    fullWidth
                    size="small"
                    sx={{ mt: 1 }}
                    variant="outlined"
                    disabled={disabled}
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    onClick={() => setOpen(true)}
                >
                    Пропорция по ингредиенту
                </Button>
                <Dialog
                    open={open}
                    onClose={() => setOpen(false)}
                    aria-labelledby={titleId}
                    aria-describedby={descriptionId}
                    slots={{ transition: SlideUp }}
                    slotProps={{
                        paper: {
                            // Высота и нижняя граница — по visual viewport: так поле
                            // и кнопка остаются над экранной клавиатурой. Без API
                            // работает CSS-fallback с 100dvh ниже.
                            style: viewportFrame ? {
                                height: `${viewportFrame.height}px`,
                                bottom: `${viewportFrame.bottom}px`,
                                top: 'auto',
                                maxHeight: 'none',
                            } : undefined,
                            sx: {
                                m: 0,
                                width: '100%',
                                maxWidth: '100%',
                                maxHeight: 'calc(100vh - 8px)',
                                '@supports (height: 100dvh)': {
                                    maxHeight: 'calc(100dvh - 8px)',
                                },
                                position: 'fixed',
                                bottom: 0,
                                left: 0,
                                right: 0,
                                borderRadius: '16px 16px 0 0',
                                display: 'flex',
                                flexDirection: 'column',
                                overflow: 'hidden',
                            },
                        },
                    }}
                >
                    <Box sx={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 1,
                        pl: 2,
                        pr: 1,
                        pt: 1,
                        flexShrink: 0,
                    }}>
                        <Typography id={titleId} component="h2" variant="h5" sx={{ flex: 1, pt: 1 }}>
                            Пропорция по ингредиенту
                        </Typography>
                        <IconButton aria-label="Закрыть" onClick={() => setOpen(false)}>
                            <CloseIcon />
                        </IconButton>
                    </Box>
                    <Box
                        onFocusCapture={handleFocusCapture}
                        sx={{
                            px: 2,
                            pb: 'max(16px, env(safe-area-inset-bottom))',
                            position: 'relative',
                            overflowY: 'auto',
                            overscrollBehavior: 'contain',
                            WebkitOverflowScrolling: 'touch',
                            flex: '1 1 auto',
                            minHeight: 0,
                        }}
                    >
                        <Typography id={descriptionId} variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Выберите ингредиент и укажите количество — остальные ингредиенты пересчитаются.
                        </Typography>
                        <ProportionByIngredientForm
                            ingredients={ingredients || []}
                            setMultiplier={setMultiplier}
                            setOpen={setOpen}
                            usePortal={false}
                        />
                    </Box>
                </Dialog>
            </Box>
        );
    }

    return (
        <Paper sx={{ mb: 3, padding: "16px", width: { lg: "400px" }}}>
            <Typography variant="h5" sx={{ mb: 3 }}>
                Изменить количество ингредиентов:
            </Typography>
            <RecipeCalcButtons setMultiplier={setMultiplier} disabled={disabled} />

            <Button
                sx={{ display: "block", width: "100%", mb: 3 }}
                variant="outlined"
                disabled={disabled}
                onClick={() => setOpen(!open)}
            >
                Пропорция по ингредиенту
            </Button>
            {open ? (
                <ProportionByIngredientForm
                    ingredients={ingredients || []}
                    setMultiplier={setMultiplier}
                    setOpen={setOpen}
                />
            ) : null}
        </Paper>
    );
};

export default RecipeCalculator;
