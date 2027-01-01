'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { css, cx } from '../styled-system/css';
import { center, flex } from '../styled-system/patterns';
import { Button } from './ui/button';

const panel = css({
  pos: 'fixed', maxW: 'none', maxH: 'none', m: '0', overflow: 'hidden', rounded: 'xl',
  inset: '1rem', w: 'calc(100% - 2rem)', h: 'calc(100% - 2rem)', bg: 'bg', color: 'text',
  transformOrigin: 'bottom right',
  md: {
    inset: 'auto', bottom: 'fixedButton', right: 'fixedButton', shadow: '2xl',
    w: '35rem', h: '45rem', maxW: 'calc(100% - 3rem)', maxH: 'calc(100% - 3rem)',
  },
  '&::backdrop': { bg: 'rgba(0, 0, 0, 0.2)', backdropFilter: 'blur(3px)' },
});
const fullScreenOnMobile = css({
  '@media (width < 48rem)': { inset: '0', w: '100%', h: '100%', rounded: 'none' },
});

export function RecipePanel({ title, trigger, children, shopping = false }: {
  title: string; trigger: ReactNode; children: ReactNode; shopping?: boolean;
}) {
  const heading = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const restore = useRef<(() => void) | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => () => restore.current?.(), []);

  function show() {
    if (!dialog.current || dialog.current.open) return;
    const previous = document.body.style.overflow;
    dialog.current.showModal();
    document.body.style.overflow = 'hidden';
    restore.current = () => { document.body.style.overflow = previous; };
    setOpen(true);
  }

  return <>
    <Button className={cx('panda-ui', css({
      pos: 'fixed', bottom: 'fixedButton', right: 'fixedButton', p: '0.8rem', zIndex: '999',
    }))} circle type="button" aria-label={`Ouvrir la ${title.toLowerCase()}`} onClick={show}>
      {trigger}
    </Button>
    <dialog className={cx('panda-ui recipe-panel', panel, shopping && fullScreenOnMobile)} ref={dialog} aria-labelledby={heading}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      onClose={() => {
        restore.current?.();
        restore.current = null;
        setOpen(false);
      }}>
      <div className={flex({ direction: 'column', h: '100%' })}>
        <div className={cx(
          css({ pos: 'relative', bg: 'primary', py: '0.3rem', flexShrink: 0 }),
          shopping ? css({ px: { base: '1rem', xsm: '1.56rem' } }) : css({ px: '1rem' }),
        )}>
          <h2 id={heading} className={css({ fontSize: '1.2rem', fontWeight: '600', color: 'white', textAlign: 'center' })}>
            {title}
          </h2>
          <form method="dialog">
            <button type="submit" aria-label={`Fermer la ${title.toLowerCase()}`} className={center({
              pos: 'absolute', top: '50%', right: '0.4rem', transform: 'translateY(-50%)',
              p: '0.3rem', color: 'white', transitionDuration: '200ms', _hover: { color: 'rgba(255, 255, 255, 0.6)' },
            })}>
              <span className={cx('material-icons-round', css({ fontSize: '1.4rem!' }))} aria-hidden="true">close</span>
            </button>
          </form>
        </div>
        <div className={cx(css({ minH: '0', flex: '1' }),
          !shopping && css({ overflow: 'auto', p: '1rem 1.56rem 2rem' }),
        )}>{open && children}</div>
      </div>
    </dialog>
  </>;
}
