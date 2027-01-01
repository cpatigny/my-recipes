import type { ComponentProps } from 'react';
import { css, cx } from '../../styled-system/css';

const floated = { transform: 'scale(0.8) translateY(-100%)', top: '0' };

export function UnderlineInput({ label, className, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className={cx(className, css({ pos: 'relative', m: '0.7rem 0 0.2rem', fontSize: 'text' }))}>
      <input {...props} placeholder=" " className={cx('peer', css({
        w: '100%', color: 'text', p: '0.375rem 0', borderBottom: '1px solid #dadce0',
        transitionDuration: 'var(--interaction-duration)',
        _focus: { borderColor: 'primary' },
        '&:not(:placeholder-shown) + span': floated,
      }))} />
      <span className={css({
        pos: 'absolute', left: '0', top: '50%', transform: 'translateY(-50%)',
        color: '#6D6D6D', pointerEvents: 'none', transformOrigin: 'left', fontSize: '1rem',
        transitionDuration: 'var(--interaction-duration)',
        _peerFocus: { color: 'primary', ...floated },
      })}>{label}</span>
    </label>
  );
}
