import type {ReactNode,CSSProperties} from 'react'
import type {SceneVisualConfig} from '../../lib/visuals/scene-config'
import {SceneBackground} from './SceneBackground'
import {CharacterSprite} from './CharacterSprite'
import styles from './scene.module.css'
export function SceneFrame({config,children,dialogue,effects,guides=false}:{config:SceneVisualConfig;children?:ReactNode;dialogue?:ReactNode;effects?:ReactNode;guides?:boolean}) {
  return <div className={styles.frame} data-scene={config.id} aria-label="场景组合预览">
    <SceneBackground assetId={config.backgroundAssetId} fit={config.fit} focalXPercent={config.focalXPercent} focalYPercent={config.focalYPercent}/>
    {config.sprites.map(sprite=><CharacterSprite key={sprite.id} placement={sprite}/>)}
    {guides&&<div className={styles.guides} aria-hidden="true"><span>安全区 / 底部中心锚点</span>{config.sprites.filter(sprite=>sprite.visible).map(sprite=><i key={sprite.id} style={{left:`${sprite.xPercent}%`,bottom:`${sprite.bottomPercent}%`}}/>)}</div>}
    <div className={styles.ui}>{children}</div>
    {dialogue&&<div className={styles.dialogueSlot} style={{width:`${config.dialogue.widthPercent}%`,bottom:`${config.dialogue.bottomPercent}%`,left:`${config.dialogue.xPercent}%`}}>{dialogue}</div>}
    <div className={styles.effects}>{effects}</div>
  </div>
}
