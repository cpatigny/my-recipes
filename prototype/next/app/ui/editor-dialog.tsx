import type { ReactNode } from 'react';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { css, cx } from '../../styled-system/css';

export function EditorDialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  return (
    <ModalOverlay isOpen isDismissable onOpenChange={open => { if (!open) close(); }}
      className={css({
        pos: 'fixed', inset: '0', zIndex: '100', bg: 'rgba(0,0,0,.2)',
        display: 'flex', flexDir: 'column', alignItems: 'center', p: '1rem', overflowY: 'auto',
      })}>
      <Modal className={cx('panda-ui', css({
        w: 'full', maxW: '31.25rem', my: 'auto', flexShrink: '0', fontFamily: 'default',
      }))}>
        <Dialog className={css({ pos: 'relative', m: 'auto', bg: 'white', p: '1.4rem 2rem', rounded: '1.25rem' })}>
          <Heading slot="title" className={css({ mb: '0.5rem', fontSize: '1.7rem', fontWeight: '600' })}>{title}</Heading>
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
