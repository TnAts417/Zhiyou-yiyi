import { useEffect, useId, useRef, useState, type CSSProperties, type Dispatch, type ReactNode } from 'react';
import type { SkeletonEvent, SkeletonState } from './state';
import { skeletonAssets, type AssetName } from './assets';
import styles from './ui-skeleton.module.css';

export type ViewProps = { state: SkeletonState; dispatch: Dispatch<SkeletonEvent> };

function CharacterSketch({ defeated = false }: { defeated?: boolean }) {
  return <svg viewBox="0 0 400 560" aria-hidden="true" className={styles.characterSketch}>
    <path d="M63 556 82 358Q89 322 143 307L165 281h73l25 27q65 14 76 64l29 184" fill="#263d48" stroke="#b49a72" strokeWidth="2" />
    <path d="m144 309 56 173 56-173-36-15h-43Z" fill="#ded4b9" />
    <path d="m196 334-12 25 16 113 19-113-14-25" fill="#8b3e38" />
    <path d="m148 312-24 60 39 9-16 36 53 65m51-170 27 60-39 9 17 36-56 65" fill="none" stroke="#6b8181" strokeWidth="3" />
    <path d="m171 253-4 49 33 33 31-34-4-50" fill="#bca88e" />
    <path d="M144 161q-10-74 56-79 72 3 62 82l-10 75q-13 43-51 49-38-7-53-49Z" fill="#d2bda0" stroke="#aa997e" strokeWidth="2" />
    <path d="m142 201-11-49q-6-83 60-84 70-20 83 66l-10 68-16-64q-26 28-66 22l-27 54-4-57Z" fill="#1b2932" />
    <path d={defeated ? 'm164 207 21-9m31 0 22 9m-40 8-7 24 13 2m-21 22q18-8 36 0' : 'm164 202 21-4m31 0 22 5m-40 12-7 24 13 2m-21 18q18 9 36-1'} stroke="#6b5e50" strokeWidth="3" fill="none" />
    <path d="m89 378 30 107 95-5 5 41-116 9q-41 1-40-44m251-105-32 89-71 10 4 41 100-9q36-3 28-58" fill="#2b444d" stroke="#6b8181" strokeWidth="2" />
    <path d="m214 481 44-10 20 15-17 17-43 16m-5-38 21 4m-20 8 25 2" fill="#d2bda0" stroke="#aa997e" strokeWidth="2" />
  </svg>;
}

export function AssetSlot({ name, className = '' }: { name: AssetName; className?: string }) {
  const asset = skeletonAssets[name];
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const geometry = asset.geometry;
  let imageStyle: CSSProperties | undefined;
  if (geometry) {
    const [left, top, right, bottom] = geometry.bounds;
    const height = bottom - top;
    imageStyle = {
      height: `${100 * geometry.height / height}%`,
      bottom: `${100 * (bottom - geometry.height) / height}%`,
      translate: `-${50 * (left + right) / geometry.width}% 0`,
    };
  }
  return <div className={`${styles.assetSlot} ${className}`} data-asset-slot={name} data-kind={asset.kind} data-label={asset.label} data-aligned={Boolean(imageStyle)}>
    {asset.src && asset.src !== failedSource ? <img src={asset.src} alt="" draggable={false} style={imageStyle} onError={() => setFailedSource(asset.src)} /> : <div className={styles.assetPlaceholder} aria-hidden="true">
      {asset.kind === 'portrait' ? <CharacterSketch defeated={name === 'prosecutionAcknowledging'} /> : asset.kind === 'cover' ? <div className={styles.coverSketch}><span>CASE FILE / 02</span><b>消失的三年</b><i /><small>时间 · 成长 · 选择</small></div> : asset.kind === 'evidence' ? <div className={styles.evidenceSketch} data-object={name}><span>{name === "evidenceTime" ? "时" : name === "evidenceGrowth" ? "记" : "衡"}</span><i /><i /><i /></div> : name === 'courtroomForeground' ? <div className={styles.benchSketch} /> : asset.kind === 'scene' ? <div className={styles.architecture}><div className={styles.lightWindow} /><div className={styles.pillars}><i /><i /><i /><i /></div><div className={styles.wallSeal}>衡</div><div className={styles.backBench} /><div className={styles.floorGrid} /></div> : null}
    </div>}
  </div>;
}

export function Scene({ name, children }: { name: AssetName; children?: ReactNode }) {
  return <div className={styles.scene} data-scene={name}><AssetSlot name={name} className={styles.sceneBackground} /><div className={styles.sceneVignette} />{children}</div>;
}

export function Dialogue({ speaker, text, tag = '演示台词', complete = false, onRead, immersive = false }: { speaker: string; text: string; tag?: string; complete?: boolean; onRead?: () => void; immersive?: boolean }) {
  const [visible, setVisible] = useState(0);
  const typingTimer = useRef<number | undefined>(undefined);
  const textId = useId();
  useEffect(() => {
    if (complete || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setVisible(text.length); return; }
    setVisible(0);
    let count = 0;
    typingTimer.current = window.setInterval(() => { count += 2; setVisible(Math.min(count, text.length)); if (count >= text.length) window.clearInterval(typingTimer.current); }, 28);
    return () => window.clearInterval(typingTimer.current);
  }, [text, complete]);
  return <section className={styles.dialogueBox} aria-label="庭审对白" data-immersive={immersive || undefined}>
    <div className={styles.speakerPlate}>{speaker}{immersive && tag && <span>{tag}</span>}</div>{!immersive && <span className={styles.dialogueTag}>{tag}</span>}
    <button className={styles.dialogueText} onClick={() => { window.clearInterval(typingTimer.current); setVisible(text.length); onRead?.(); }} aria-label="显示完整对白" aria-describedby={textId}><span id={textId} className={styles.srOnly}>{text}</span><span aria-hidden="true">{complete ? text : text.slice(0, visible)}{!complete && visible < text.length && <span className={styles.dialogueCursor}>▾</span>}</span></button>
  </section>;
}

export function GameDialog({ title, subtitle, children, onClose, wide = false, className = '', footer, hideHeader = false }: { title: string; subtitle?: string; children: ReactNode; onClose: () => void; wide?: boolean; className?: string; footer?: ReactNode; hideHeader?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
  return <dialog ref={dialog} className={`${styles.gameDialog} ${wide ? styles.wideDialog : ''} ${className}`}
    aria-label={hideHeader ? title : undefined} aria-labelledby={hideHeader ? undefined : headingId}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    {!hideHeader && <header className={styles.dialogHeader}><div><small>{subtitle}</small><h2 id={headingId}>{title}</h2></div><button className={styles.closeButton} onClick={onClose} aria-label={`关闭${title}`}>×</button></header>}
    <div className={styles.dialogContent}>{children}</div>
    {footer && <footer className={styles.dialogFooter}>{footer}</footer>}
  </dialog>;
}

export function PreviewTag({ children }: { children: ReactNode }) { return <span className={styles.previewTag}>{children}</span>; }
