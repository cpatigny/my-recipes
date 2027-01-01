'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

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
    <button className="recipe-panel-trigger" type="button" aria-label={`Ouvrir la ${title.toLowerCase()}`} onClick={show}>
      {trigger}
    </button>
    <dialog className={shopping ? 'recipe-panel recipe-panel--shopping' : 'recipe-panel'} ref={dialog} aria-labelledby={heading}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      onClose={() => {
        restore.current?.();
        restore.current = null;
        setOpen(false);
      }}>
      <div className="recipe-panel-shell">
        <div className="recipe-panel-header">
          <h2 id={heading}>{title}</h2>
          <form method="dialog">
            <button type="submit" aria-label={`Fermer la ${title.toLowerCase()}`}>
              <span className="material-icons-round" aria-hidden="true">close</span>
            </button>
          </form>
        </div>
        <div className="recipe-panel-body">{open && children}</div>
      </div>
    </dialog>
  </>;
}
