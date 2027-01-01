import { css, cx } from '../styled-system/css';
import { flex } from '../styled-system/patterns';

const completed = 'orange.400';
const hovered = 'orange.550';

export function EditorProgress({ stages, step, reachedStep, pending, select }: {
  stages: string[];
  step: number;
  reachedStep: number;
  pending: boolean;
  select: (index: number) => void;
}) {
  return (
    <ol className={cx('panda-ui editor-progress', flex({
      justify: 'center', fontFamily: 'default', pb: { base: '0', sm: '2rem' },
    }))}
      aria-label="Étapes de la recette">
      {stages.map((stage, index) => (
        <li key={stage} data-active={index === step} data-completed={index < reachedStep}
          className={flex({ align: 'center' })}>
          {index > 0 && <span aria-hidden="true" className={css({
            h: '2px',
            rounded: 'full',
            bg: '#e0e0e0',
            transitionDuration: 'var(--interaction-duration)',
            w: { base: '12vw', sm: '4rem', md: '7rem' },
            m: { base: '0.1rem', sm: '0 0.2rem', md: '0 0.3rem' },
            '[data-active=true] &, [data-completed=true] &': { bg: completed },
          })} />}
          <div className={css({ pos: 'relative' })}>
            <button type="button" aria-label={stage} aria-current={index === step ? 'step' : undefined}
              disabled={pending || index === step || index > reachedStep || index > step + 1}
              onClick={() => select(index)} className={css({
                p: '0.19rem',
                rounded: 'full',
                border: '2px solid transparent',
                _disabled: { cursor: 'default' },
                '[data-completed=true][data-active=true] &': { borderColor: completed },
              })}>
              <span className={cx('editor-step-number', flex({
                justify: 'center',
                align: 'center',
                w: { base: '2rem', md: '2.4rem' },
                h: { base: '2rem', md: '2.4rem' },
                rounded: 'full',
                border: '3px solid #e0e0e0',
                color: '#b4b4b4',
                transitionDuration: 'var(--interaction-duration)',
                '[data-completed=true] &': {
                  borderColor: completed,
                  bg: completed,
                  color: 'white',
                },
                '[data-completed=true] button:enabled:hover &': { borderColor: hovered, bg: hovered },
                '[data-active=true] &': { borderColor: completed, color: hovered },
                '[data-completed=true][data-active=true] &': { color: 'white' },
              }))}>{index + 1}</span>
            </button>
            <span className={css({
              display: { base: 'none', sm: 'block' },
              pos: 'absolute',
              bottom: '0',
              left: '50%',
              transform: 'translate(-50%, calc(100% + 0.6rem))',
              pointerEvents: 'none',
            })}>{stage}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
