import React from "react";
import styles from './style.module.css';
import {Ingredient} from "@/features/recipes/types";
import {Box, Button, Input, InputAdornment, Typography} from "@mui/material";
import Select from '@/ui/Select';

type Props = {
    ingredients: Ingredient[];
    setMultiplier: (value: number) => void
    setOpen: (value: false) => void;
    usePortal?: boolean;
};
export const ProportionByIngredientForm: React.FC<Props> = ({ingredients, setMultiplier, setOpen, usePortal = true}) => {
    const options = React.useMemo(() =>
            ingredients?.map(ing => ({
                value: ing.uid,
                label: ing.name,
                amount: ing.amount,
                unit: ing.unit,
            })) || [],
        [ingredients]
    );

    const [selected, setSelected] = React.useState<typeof options[0] | null>(
        options[0] || null
    );

    const [inputValue, setInputValue] = React.useState(
        selected ? selected.amount : ''
    );

    // Если нет опций, показываем заглушку
    if (!options.length) {
        return <Typography>Нет ингредиентов</Typography>;
    }

    // Количество подставляется прямо в обработчике выбора, а не эффектом по `selected`:
    // оба обновления попадают в один рендер, без лишнего коммита и кадра,
    // где в селекте уже новый ингредиент, а в поле — количество старого.
    const handleSelect = (value: typeof options[0] | null) => {
        setSelected(value);
        if (value) {
            setInputValue(value.amount);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInputValue(e.target.value);
        // Здесь можно парсить значение и обновлять selected если нужно
    };

    const handleClick = () => {
        const initialAmount = selected?.amount as number;
        const result= +inputValue / initialAmount;
        setMultiplier(Number(result.toFixed(2)));
        setOpen(false);
    };


    return(
        <Box className={styles.Changer}>
            {/* На узком экране (мобильный диалог) поля идут друг под другом и не
                обрезаются по ширине; с sm возвращается строка с полем фиксированной ширины. */}
            <Box sx={{
                display: 'flex',
                flexDirection: {xs: 'column', sm: 'row'},
                justifyContent: 'space-between',
                gap: '16px',
                width: '100%',
                mb: 2,
                alignItems: {xs: 'stretch', sm: 'center'},
            }}>

                <Select
                    className={styles.Select}
                    options={options || []}
                    value={selected}
                    onChange={handleSelect}
                    usePortal={usePortal}
                    aria-label="Ингредиент"
                />
                <Input
                    value={inputValue}
                    className={styles.Input}
                    sx={{width: {xs: '100%', sm: '90px'}}}
                    onChange={handleInputChange}
                    inputProps={{'aria-label': 'Количество ингредиента'}}
                    endAdornment={
                        <InputAdornment component={'span'} position="end" sx={{ lineHeight: '24px', paddingBottom: '0'}}>
                            <Typography component="span" variant="body2">
                                {selected?.unit || ''}
                            </Typography>
                        </InputAdornment>
                    }
                />
            </Box>
            <Button variant={'contained'} fullWidth onClick={handleClick}>Пересчитать количество ингредиентов</Button>
        </Box>
    );
};
