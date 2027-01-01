'use client';

import { Checkbox } from 'react-aria-components';
import { css } from '../../styled-system/css';
import { flex, square } from '../../styled-system/patterns';

export function IngredientCheckbox({ amount, description, checked, onChange }: {
  amount: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Checkbox className={flex({ align: 'center', mb: '1.25rem', fontSize: '1.2rem' })}
      isSelected={checked} onChange={onChange}>
      {({ isSelected, isFocused }) => (
        <>
          <span aria-hidden="true" data-focused={isFocused} data-selected={isSelected} className={square({
            size: '1.125rem', bg: 'transparent', border: '2px solid rgba(0, 0, 0, 0.65)',
            rounded: '0.1875rem', pos: 'relative', p: '0',
            '[data-focused=true]&': { outline: '2px solid #000', outlineOffset: '3px' },
            '[data-selected=true]&': { borderColor: 'transparent' },
          })}>
            {isSelected && <span className={css({
              pos: 'absolute', top: '-3px', left: '3px', h: '1rem', w: '0.5rem',
              borderWidth: '0 2px 2px 0', borderColor: 'primary', transform: 'rotate(45deg)',
            })} />}
          </span>
          <span className={css({ flex: '1', cursor: 'pointer', pl: '1.125rem', fontSize: '1.1rem' })}>
            {amount && <><b>{amount}</b>{' '}</>}{description}
          </span>
        </>
      )}
    </Checkbox>
  );
}
