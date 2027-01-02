'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';
import { css, cx } from '../../styled-system/css';

type Props = Omit<ImageProps, 'src' | 'onError'> & { src?: string; placeholderClass?: string };

export function RecipePicture(props: Props) {
  // A replacement photo gets a fresh attempt, even if its predecessor failed.
  return <PictureAttempt key={props.src} {...props} />;
}

function PictureAttempt({ src, alt, placeholderClass, ...props }: Props) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className={cx('recipe-photo-placeholder', placeholderClass, css({
        display: 'grid', placeItems: 'center', color: '#dfdfdf',
      }))} role={alt ? 'img' : undefined} aria-label={alt ? 'Photo indisponible' : undefined}
        aria-hidden={alt ? undefined : true}>
        <span className="material-icons-round" aria-hidden="true">image</span>
      </span>
    );
  }
  return <Image {...props} src={src} alt={alt} onError={() => setFailed(true)} />;
}
