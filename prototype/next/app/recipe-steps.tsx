import { Fragment } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { css, cx } from '../styled-system/css';

export function RecipeSteps({ steps }: { steps: { id: string; content: string }[] }) {
  return steps.map((step, index) => (
    <Fragment key={step.id}>
      <h3 className={css({
        fontSize: 'clamp(1.36rem, 1.1916rem + 0.8421vw, 1.56rem)',
        fontWeight: '700',
        m: '2.2rem 0 0.625rem',
      })}>ÉTAPE {index + 1}</h3>
      <div className={cx('recipe-instructions', css({
        '& p': { fontSize: '1.2rem', lineHeight: '150%', mt: '0.625rem', color: 'text' },
      }))}>
        <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{step.content}</ReactMarkdown>
      </div>
    </Fragment>
  ));
}
