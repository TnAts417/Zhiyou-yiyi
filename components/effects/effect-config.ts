export type EffectKind = 'objection' | 'press' | 'present' | 'reversal'
export type EffectEvent = {id: string; kind: EffectKind}
export type FinishReason = 'completed' | 'skipped' | 'cancelled'
export type EffectFinish = (eventId: string, reason: FinishReason) => void

export interface EffectConfig {
  label: string
  src: string
  durationMs: number
  enterMs: number
  exitMs: number
  delayMs: number
  width: number
  shade: number
  accent: string
  from: string
  easing: string
}

export const effectKinds: EffectKind[] = ['objection', 'press', 'present', 'reversal']
export const effectConfig: Record<EffectKind, EffectConfig> = {
  objection: {label:'异议', src:'/assets/effects/objection.png', durationMs:1050, enterMs:220, exitMs:250,
    delayMs:0, width:60, shade:0.12, accent:'#b09aa5', from:'translateX(-8px) scale(.94)', easing:'ease-out'},
  press: {label:'追问', src:'/assets/effects/press.png', durationMs:850, enterMs:200, exitMs:200,
    delayMs:0, width:50, shade:0.08, accent:'#9eada0', from:'translateX(-16px)', easing:'ease-out'},
  present: {label:'举证', src:'/assets/effects/present.png', durationMs:1100, enterMs:240, exitMs:250,
    delayMs:0, width:55, shade:0.10, accent:'#a9afac', from:'translateY(20px) scale(.97)', easing:'ease-out'},
  reversal: {label:'认知逆转', src:'/assets/effects/reversal.png', durationMs:2200, enterMs:550, exitMs:450,
    delayMs:300, width:75, shade:0.35, accent:'#c9b48a', from:'translateY(6px) scale(.985)', easing:'ease-in-out'},
}

export function isEffectKind(value: unknown): value is EffectKind {
  return typeof value === 'string' && effectKinds.includes(value as EffectKind)
}

export function playbackSpeed(value: number) {
  return Number.isFinite(value) ? Math.min(2, Math.max(0.25, value)) : 1
}

export function effectTiming(kind: EffectKind, reducedMotion: boolean) {
  return reducedMotion
    ? {durationMs:450, enterMs:80, exitMs:100, delayMs:0}
    : effectConfig[kind]
}
