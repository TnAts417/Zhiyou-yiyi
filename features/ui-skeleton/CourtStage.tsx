import { useEffect, useState, type CSSProperties } from 'react';
import manifest from './court-assets.json';
import { actorAnchors, actorClipPath, courtPresentation, portraitPath, type Identity, type Semantic } from './court-presentation';
import type { AssetName } from './assets';
import { AssetSlot } from './components';
import styles from './court-stage.module.css';

type Props = {
  speaker: Identity; semantic: Semantic; reaction?: Semantic;
  leftLabel: string; rightLabel: string; effect?: AssetName | null;
  onSkip?: () => void; dynamicCamera?: boolean; playerSide?: '正方' | '反方'; impact?: 'objection' | 'reversal';
};
function Actor({ identity, semantic, active }: { identity: Identity; semantic: Semantic; active: boolean }) {
  const requested = portraitPath(identity, semantic);
  const fallback = portraitPath(identity);
  const [failed, setFailed] = useState<string[]>([]);
  const src = failed.includes(requested) ? fallback : requested;
  const anchor = actorAnchors[identity], scale = anchor.visibleHeight / 1000;
  return <div className={styles.actor} data-actor={identity} data-active={active} data-semantic={semantic}
    style={{ left: `${(anchor.headX - 550 * scale) / 1672 * 100}%`, top: `${(anchor.headTop - 100 * scale) / 941 * 100}%`, width: `${1100 * scale / 1672 * 100}%`, height: `${1200 * scale / 941 * 100}%`, zIndex: anchor.layer,
      clipPath: actorClipPath(identity) } as CSSProperties}>
    {!failed.includes(src) ? <img src={src} alt={identity === 'judge' ? '刘看山法官' : identity === 'defense' ? '刘看山律师' : '刘看山检察官'} draggable={false} onError={() => setFailed(items => [...items, src])} />
      : <span className={styles.missing}>角色图片暂不可用</span>}
  </div>;
}
export default function CourtStage({ speaker, semantic, reaction = 'neutral', leftLabel, rightLabel, effect, onSkip, dynamicCamera = courtPresentation.dynamicCamera, playerSide='正方', impact }: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  useEffect(() => { manifest.portraits.forEach(asset => { const image = new Image(); image.src = asset.src; }); }, []);
  const requestedCamera = effect === 'presentEffect' ? 'evidence' : speaker === 'judge' ? 'judge' : semantic === 'question' || semantic === 'objection' ? speaker : 'default';
  const camera = dynamicCamera ? requestedCamera : 'default';
  return <div className={styles.viewport} data-court-stage data-impact={impact} data-camera={camera} data-dynamic-camera={dynamicCamera} data-requested-camera={requestedCamera} aria-label={`三席法庭，左席正方 · ${leftLabel}，右席反方 · ${rightLabel}，中立法官`}>
    <div className={styles.world} data-court-world>
      <div className={styles.camera} data-camera-world>
        {manifest.layers.filter(layer => layer.id !== 'reference').map(layer => <img key={layer.id} src={layer.src} alt="" draggable={false} className={styles.layer} data-court-layer={layer.id}
          style={{ zIndex: layer.id === 'background' ? 0 : layer.id === 'judge-desk' ? 3 : 6 }} onError={() => setFailed(items => items.includes(layer.id) ? items : [...items, layer.id])} />)}
        <Actor identity="judge" semantic={speaker === 'judge' ? semantic : 'judge_neutral'} active={speaker === 'judge'} />
        <Actor identity="defense" semantic={speaker === 'defense' ? semantic : playerSide==='反方'?reaction:'neutral'} active={speaker === 'defense'} />
        <Actor identity="prosecution" semantic={speaker === 'prosecution' ? semantic : playerSide==='正方'?reaction:'neutral'} active={speaker === 'prosecution'} />
      </div>
    </div>
    {failed.length > 0 && <p className={styles.loadError} role="status">场景图层加载失败，请刷新重试。庭审操作仍可使用。</p>}
    {effect && <div className={styles.effect} data-court-effect={effect} aria-label="庭审演出"><AssetSlot name={effect} /></div>}
    {onSkip && <button className={styles.skip} onClick={onSkip}>跳过演出</button>}
  </div>;
}
