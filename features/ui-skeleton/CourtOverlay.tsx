import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { skeletonAssets } from './assets';
import archive from './archive-ui/archive-ui.module.css';
import ui from './court-overlay.module.css';

/** Scoped to auxiliary overlays: the court stage and final verdict keep their own surfaces. */
export default function CourtOverlay({ kind, title, subtitle, children, footer, onClose, locked = false, className = '' }: {
  kind: 'record' | 'closing' | 'menu' | 'dossier'; className?: string; title: string; subtitle?: string; children: ReactNode | ((close: () => void) => ReactNode);
  footer?: ReactNode | ((close: () => void) => ReactNode); onClose: () => void; locked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null), timer = useRef<number | undefined>(undefined);
  const titleId = useId();
  const [closing, setClosing] = useState(false);
  const art = kind === 'dossier' ? '/assets/ui/case-document.webp' : kind === 'record' ? skeletonAssets.notebookPaper.src! : `/assets/court-overlay/${kind === 'menu' ? 'menu-cover' : 'closing-document'}.webp`;
  useEffect(() => {
    const element = ref.current, trigger = document.activeElement;
    element?.showModal();
    return () => {
      window.clearTimeout(timer.current); element?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  function requestClose() {
    if (closing || locked) return;
    setClosing(true);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) onClose();
    else timer.current = window.setTimeout(onClose, 180);
  }
  return <dialog ref={ref} className={`${archive.theme} ${ui.overlay} ${className}`} data-court-overlay={kind} data-closing={closing}
    aria-labelledby={titleId} onCancel={event => { event.preventDefault(); requestClose(); }} onKeyDown={event=>{
      if(closing){event.preventDefault();return}
      if(event.key!=='Tab')return;
      const controls=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button,input,textarea,select,a[href],summary,[tabindex]'))
        .filter(element=>element.tabIndex>=0&&!element.matches(':disabled')&&element.getClientRects().length>0);
      const first=controls[0],last=controls.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
    }}>
    <div className={ui.art} data-overlay-art style={{ backgroundImage: `url("${art}")`, borderImageSource: `url("${art}")` }} aria-hidden="true" />
    <div className={ui.content} data-overlay-safe-area>
    <header className={ui.header}><div><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      <button className={ui.close} type="button" disabled={locked||closing} onClick={requestClose} aria-label={`关闭${title}`}><span aria-hidden="true">×</span></button>
    </header>
    <div className={ui.body} tabIndex={0} inert={closing} aria-label={`${title}正文`} data-overlay-body>{typeof children==='function'?children(requestClose):children}</div>
    {footer && <footer className={ui.footer} inert={closing}>{typeof footer==='function'?footer(requestClose):footer}</footer>}
    </div>
  </dialog>;
}
