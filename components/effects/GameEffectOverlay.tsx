'use client'

import {useEffect, useRef, useState, type CSSProperties} from 'react'
import {effectConfig, effectTiming, playbackSpeed, type EffectEvent, type EffectFinish, type FinishReason} from './effect-config'
import {preloadEffects, type AssetStatus} from './effect-assets'
import {useReducedMotion} from './useGameEffects'
import styles from './game-effects.module.css'

export interface GameEffectOverlayProps {
  event: EffectEvent | null
  onFinish: EffectFinish
  reducedMotion?: boolean
  speed?: number
  /** Preview-only tuning; never changes the shared configuration. */
  width?: number
  shade?: number
  assetReloadKey?: number
}

export default function GameEffectOverlay(props: GameEffectOverlayProps) {
  const [assets, setAssets] = useState<Partial<Record<EffectEvent['kind'], AssetStatus>>>({})
  useEffect(() => preloadEffects((kind, status) => setAssets(previous => ({...previous, [kind]:status}))), [props.assetReloadKey])
  const reduced = useReducedMotion(props.reducedMotion)
  if (!props.event) return null
  return <Playback key={props.event.id} {...props} event={props.event} reduced={reduced}
    assetStatus={assets[props.event.kind] ?? 'loading'}/>
}

function Playback({event, onFinish, speed = 1, width, shade, reduced, assetStatus}: GameEffectOverlayProps & {
  event: EffectEvent; reduced: boolean; assetStatus: AssetStatus
}) {
  const config = effectConfig[event.kind]
  const title = useRef<HTMLDivElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const animations = useRef<Animation[]>([])
  const progress = useRef(0)
  const ended = useRef(false)
  const lifecycle = useRef(0)
  const callback = useRef(onFinish)
  callback.current = onFinish
  const [imageFailed, setImageFailed] = useState(false)
  const ready = assetStatus !== 'loading'
  const timing = effectTiming(event.kind, reduced)
  const duration = timing.durationMs

  const complete = useRef((reason: FinishReason) => {
    if (ended.current) return
    ended.current = true
    callback.current(event.id, reason)
  }).current

  useEffect(() => {
    // The deferred cleanup ignores StrictMode's immediate setup/cleanup/setup probe.
    const generation = ++lifecycle.current
    return () => {queueMicrotask(() => {if (lifecycle.current === generation) complete('cancelled')})}
  }, [complete])

  useEffect(() => {
    if (!ready || !title.current || !veil.current) return
    const {enterMs, exitMs, delayMs} = effectTiming(event.kind, reduced)
    const transform = reduced ? 'none' : config.from
    // One composed PNG. No independent animation of its baked-in lettering/backplate.
    const frames: Keyframe[] = [
      {opacity:0, transform, offset:0},
      ...(delayMs ? [{opacity:0, transform, offset:delayMs / duration}] : []),
      {opacity:1, transform:reduced ? 'none' : 'translate(0, 0) scale(1)', offset:(delayMs + enterMs) / duration, easing:config.easing},
      {opacity:1, transform:reduced ? 'none' : 'translate(0, 0) scale(1)', offset:(duration - exitMs) / duration},
      {opacity:0, transform:reduced ? 'none' : 'translate(0, 0) scale(1)', offset:1},
    ]
    // A browser without Web Animations still gets a bounded static notice.
    if (!title.current.animate) return
    const art = title.current.animate(frames.map(frame => ({...frame, easing:config.easing})), {duration, fill:'both', easing:'linear'})
    const background = veil.current.animate([
      {opacity:0, offset:0}, {opacity:1, offset:Math.min(300, enterMs) / duration},
      {opacity:1, offset:(duration - exitMs) / duration}, {opacity:0, offset:1},
    ], {duration, fill:'both', easing:'linear'})
    animations.current = [art, background]
    for (const animation of animations.current) animation.currentTime = progress.current * duration
    art.onfinish = () => complete('completed')
    return () => {
      progress.current = Math.min(1, Number(art.currentTime ?? 0) / duration)
      for (const animation of animations.current) {animation.onfinish = null; animation.cancel()}
      animations.current = []
    }
  }, [ready, reduced, event.kind, config, duration, complete])

  useEffect(() => {
    if (!ready) return
    const rate = playbackSpeed(speed)
    for (const animation of animations.current) animation.playbackRate = rate
    const elapsed = Number(animations.current[0]?.currentTime ?? 0)
    // Also completes if animation completion is unavailable or lost in a background tab.
    const fallback = setTimeout(() => complete('completed'), Math.max(0, duration - elapsed) / rate + 120)
    return () => clearTimeout(fallback)
  }, [ready, speed, duration, reduced, complete])

  const showFallback = assetStatus === 'error' || imageFailed
  const customStyle = {
    '--effect-width':`${Number.isFinite(width) ? Math.min(90, Math.max(30, width!)) : config.width}%`,
    '--effect-shade':Number.isFinite(shade) ? Math.min(.35, Math.max(0, shade!)) : config.shade,
    '--effect-accent':config.accent,
  } as CSSProperties
  return <div className={styles.overlay} style={customStyle} data-effect={event.kind}
    data-event-id={event.id} data-motion={reduced ? 'reduced' : 'full'} data-asset-status={showFallback ? 'error' : assetStatus}>
    <div ref={veil} className={styles.veil} aria-hidden="true"/>
    <div className={styles.artPosition} aria-hidden="true">
      <div ref={title} className={styles.art}>
        {ready && !showFallback ? <img src={config.src} alt="" draggable={false} onError={() => setImageFailed(true)}/>
          : <div className={styles.fallback}><strong>{config.label}</strong><span>{ready ? '图片未能载入，已使用文字演出' : '正在载入演出素材…'}</span></div>}
      </div>
    </div>
    <span className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true">{config.label}{showFallback ? '，图片未能载入' : ''}</span>
    <button type="button" className={styles.skip} onClick={() => complete('skipped')}>跳过演出</button>
  </div>
}
