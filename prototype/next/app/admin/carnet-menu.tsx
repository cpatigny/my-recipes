'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, Dialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { css, cx } from '../../styled-system/css';
import { flex, hstack } from '../../styled-system/patterns';
import { SignOutForm } from './sign-out-form';
import './carnet-menu.css';

export type MenuLink = { path: string; title: string; icon: string };

const menuBar = css({ display: 'block', w: '100%', h: '3px', bg: 'text', rounded: 'full' });

export function CarnetMenu({ current, label, links }: { current?: string; label: string; links: MenuLink[] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia('(min-width: 48rem)');
    const closeOnDesktop = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [open]);

  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button aria-label={label} className={css({
        display: { base: 'block', md: 'none' }, w: '2.5rem', p: '0.8rem 0.4rem', cursor: 'pointer',
      })}>
        <span className={menuBar} />
        <span className={css({ display: 'block', mb: '0.5rem' })} />
        <span className={menuBar} />
      </Button>
      <ModalOverlay isDismissable className={cx('carnet-menu-overlay', css({
        pos: 'fixed', inset: '0', zIndex: '9999', bg: 'rgba(0,0,0,.6)', backdropFilter: 'blur(3px)',
      }))}>
        <Modal className={cx('panda-ui carnet-menu-panel', css({
          pos: 'absolute', top: '0', bottom: '0', right: '0', maxW: '100%',
          bg: 'bg', overflowY: 'auto', fontFamily: 'default',
        }))}>
          <Dialog className={flex({ direction: 'column', minH: '100%', p: '1rem 2.8rem', color: 'text' })}>
            <div className={flex({ justify: 'space-between', align: 'center', mb: '1.4rem' })}>
              <Heading slot="title" className={css({
                fontSize: 'text', fontWeight: '600', borderBottomWidth: '1px', borderBottomColor: 'orange.200',
              })}>Menu</Heading>
              <Button slot="close" aria-label="Fermer le menu" className={flex({
                justify: 'center', align: 'center', color: 'text', pr: '0', cursor: 'pointer',
              })}>
                <span className="material-icons-round" aria-hidden="true">close</span>
              </Button>
            </div>
            <nav aria-label="Navigation du carnet" className={flex({ direction: 'column' })}>
              {links.map(({ path, title, icon }) => (
                <Link key={path} href={path} aria-current={path === current ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  className={flex({
                    align: 'center', color: 'text', p: '0.4rem 2.8rem', fontSize: 'text',
                    mb: '0.3rem', ml: '-2.8rem', mr: '-2.8rem',
                    '&[aria-current=page]': { bg: 'rgba(0,0,0,.05)' },
                    _hover: { bg: 'rgba(0,0,0,.05)' },
                  })}>
                  <span className={cx('material-icons-round', css({ mr: '1.1rem', opacity: '.9' }))}
                    aria-hidden="true">{icon}</span>
                  {title}
                </Link>
              ))}
            </nav>
            <SignOutForm label="Déconnexion" withIcon formClassName={css({ mt: 'auto' })}
              className={hstack({ gap: '0 0.4rem', color: 'danger', cursor: 'pointer', fontSize: 'text' })} />
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
}
