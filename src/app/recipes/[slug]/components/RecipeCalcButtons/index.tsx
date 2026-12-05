import React from "react";
import {Box, Button} from "@mui/material";

type Props = {
    setMultiplier: (value: number) => void;
    disabled: boolean;
    compact?: boolean;
}

const MULTIPLIER_OPTIONS = [
    {value: 2, label: 'x2'},
    {value: 3, label: 'x3'},
    {value: 0.5, label: 'x0.5'},
];

const COMPACT_MULTIPLIER_OPTIONS = [
    {value: 0.5, label: '×0.5'},
    {value: 1, label: '×1'},
    {value: 2, label: '×2'},
    {value: 3, label: '×3'},
];

export const RecipeCalcButtons: React.FC<Props> = ({setMultiplier, disabled, compact = false}) => {
    const options = compact ? COMPACT_MULTIPLIER_OPTIONS : MULTIPLIER_OPTIONS;

    return(
        <>
            <Box sx={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: compact ? '8px' : '16px',
                width: '100%',
                mb: compact ? 0 : 2,
            }}>
                {options.map(option => (
                    <Button
                        key={option.value}
                        size={compact ? 'small' : 'medium'}
                        sx={compact ? {flex: 1, minWidth: 0, px: '4px'} : {width: '30%'}}
                        variant={'outlined'}
                        disabled={disabled}
                        onClick={() => setMultiplier(option.value)}
                    >
                        {option.label}
                    </Button>
                ))}
            </Box>
        </>
    );
};
