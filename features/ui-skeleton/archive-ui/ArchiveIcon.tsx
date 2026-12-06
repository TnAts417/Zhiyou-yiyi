import type { SVGProps } from 'react';
export type ArchiveIconName = 'speech' | 'search' | 'objection' | 'folder' | 'book' | 'back' | 'gavel' | 'menu' | 'insight' | 'clip' | 'interview' | 'exchange';
const drawings: Record<ArchiveIconName, React.ReactNode> = {
  speech: <><path d="M4 5h17l-3 13H9l-6 4 2-6H2Z"/><path d="M7 9h10M6 13h8"/></>,
  search: <><circle cx="14" cy="9" r="6.5"/><path d="m9.5 14-7 7 2 2 7-7M11 6q3-2 5 0"/></>,
  objection: <><path d="m12 2 10 10-10 10L2 12Z"/><path d="m12 6-.6 8M11.4 17h1.2" strokeWidth="2.3"/></>,
  folder: <><path d="M2 7h8l2-3h7v4M3 8h19l-3 14H1Z"/><path d="M6 7V3h8l2 4M5 12h5"/></>,
  book: <><path d="M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-3-1-6-2-10 1v16"/><path d="M5 7h4M5 10h4M15 7h4M15 10h4"/></>,
  back: <><path d="m10 5-7 7 7 7M3 12h19"/></>,
  gavel: <><path d="m12 3 8 8-3 3-8-8ZM7 8l8 8-3 3-8-8ZM13 13l-9 9M14 22h9M16 19h5v3"/></>,
  menu: <><path d="M4 6h17M4 12h17M4 18h17"/><path d="M1 6h.2M1 12h.2M1 18h.2" strokeWidth="2.5"/></>,
  insight: <><path d="M12 2 22 12 12 22 2 12Z"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5M12 17h.1"/></>,
  clip: <path d="m8 20 10-13a4 4 0 0 0-6-5L2 16a6 6 0 0 0 9 7L21 9M6 18l9-12"/>,
  interview: <><path d="M5 3h11l3 3v15H5Z"/><path d="M15 3v4h4M8 10h7M8 14h7M8 18h4"/></>,
  exchange: <><path d="M3 5h12v7H8l-3 3v-3H3Z"/><path d="M15 9h6v7h-2v3l-3-3h-5v-4"/></>,
};
/** Original 24-unit line icons. Decorative by default; text supplies accessible names. */
export function ArchiveIcon({ name, ...props }: SVGProps<SVGSVGElement> & { name: ArchiveIconName }) {
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" focusable="false" data-archive-icon={name} {...props}>{drawings[name]}</svg>;
}
