'use client'

import {useEffect, useRef, useState, useSyncExternalStore} from 'react'
import {EffectController} from './effect-controller'
import type {EffectFinish} from './effect-config'

export function useGameEffects(onFinish?: EffectFinish) {
  const finish = useRef(onFinish)
  finish.current = onFinish
  const [controller] = useState(() => new EffectController((id, reason) => finish.current?.(id, reason)))
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
  useEffect(() => () => controller.cancel(), [controller])
  return {...snapshot, play:controller.play, skip:controller.skip, cancel:controller.cancel, finish:controller.finish}
}

export function useReducedMotion(requested = false) {
  const [system, setSystem] = useState(false)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setSystem(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return requested || system
}
