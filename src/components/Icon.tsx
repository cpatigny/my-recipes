import { css, cx } from '../../styled-system/css';

interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
  name: string;
  className?: string;
  fontSize?: React.CSSProperties['fontSize'];
}

export const Icon = ({
  name,
  className = '',
  fontSize,
  ...props
}: IconProps) => (
  <span
    {...props}
    className={cx(
      'icon material-icons-round',
      className,
      css({ fontSize: `var(--fontSize)!` }),
    )}
    style={{ '--fontSize': fontSize || '1.5rem' } as React.CSSProperties}
  >
    {name}
  </span>
);
