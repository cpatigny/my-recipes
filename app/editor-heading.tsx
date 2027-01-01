import Link from 'next/link';
import { css, cx } from '../styled-system/css';
import { flex, grid } from '../styled-system/patterns';

export function EditorHeading({ title, back }: { title: string; back: string }) {
  return (
    <div className={cx('panda-ui editor-heading', grid({
      gridTemplateColumns: {
        base: '1rem 1fr 1rem', xsm: '1.5rem 1fr 1.5rem', sm: '2rem 1fr 2rem', md: '3rem 1fr 3rem',
      },
      gap: { base: '0 1rem', xsm: '0 1.5rem', md: '0 2rem' },
      m: '1.6rem 0 2.2rem',
      alignItems: 'center',
      fontFamily: 'default',
    }))}>
      <Link href={back} className={flex({ justify: 'center', align: 'center' })} aria-label="Retour">
        <span className={cx('material-icons-round', css({
          color: 'text', fontSize: { base: '2.2rem!', xsm: '2.6rem!' },
        }))} aria-hidden="true">west</span>
      </Link>
      <h1 className={css({
        fontWeight: '700',
        fontSize: 'clamp(1.6rem, -1.01rem + 9.28vw, 3.05rem)',
        justifySelf: 'center',
      })}>{title}</h1>
    </div>
  );
}
