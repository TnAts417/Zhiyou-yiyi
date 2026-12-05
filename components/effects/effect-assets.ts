import {effectConfig, effectKinds, type EffectKind} from './effect-config'

export type AssetStatus = 'loading' | 'loaded' | 'error'
const loaded = new Set<EffectKind>()

/** Preloads originals, with bounded waiting and disposable listeners/timers. Failed loads can retry. */
export function preloadEffects(onStatus: (kind: EffectKind, status: AssetStatus) => void) {
  const disposers = effectKinds.map(kind => {
    if (loaded.has(kind)) {onStatus(kind, 'loaded'); return () => {}}
    const image = new Image()
    let done = false
    const clean = () => {clearTimeout(timeout); image.onload = null; image.onerror = null}
    const settle = (status: 'loaded' | 'error') => {
      if (done) return
      done = true
      clean()
      if (status === 'loaded') loaded.add(kind)
      onStatus(kind, status)
    }
    const timeout = setTimeout(() => settle('error'), 5000)
    image.onload = () => settle('loaded')
    image.onerror = () => settle('error')
    onStatus(kind, 'loading')
    image.src = effectConfig[kind].src
    return () => {done = true; clean(); image.removeAttribute('src')}
  })
  return () => disposers.forEach(dispose => dispose())
}
