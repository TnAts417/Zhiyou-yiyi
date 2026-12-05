import {isEffectKind, type EffectEvent, type EffectFinish, type FinishReason} from './effect-config'

/** Visual state only. No history subscription or business state mutations. */
export class EffectController {
  private seen = new Set<string>()
  private waiting: EffectEvent[] = []
  private listeners = new Set<() => void>()
  private snapshot: {event: EffectEvent | null; queued: number} = {event:null, queued:0}

  private onFinish: EffectFinish
  constructor(onFinish: EffectFinish = () => {}) {this.onFinish = onFinish}

  getSnapshot = () => this.snapshot
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {this.listeners.delete(listener)}
  }

  private publish(event: EffectEvent | null) {
    this.snapshot = {event, queued:this.waiting.length}
    this.listeners.forEach(listener => listener())
  }

  play = (event: EffectEvent): boolean => {
    if (!event?.id?.trim() || !isEffectKind(event.kind) || this.seen.has(event.id)) return false
    if (this.snapshot.event && event.kind !== 'reversal' && this.waiting.length >= 3) return false
    this.seen.add(event.id)
    // Bounded consumption record; only fresh imperative commits enter this controller.
    if (this.seen.size > 512) this.seen.delete(this.seen.values().next().value!)
    const accepted = {...event}
    if (event.kind === 'reversal') {
      const interrupted = [this.snapshot.event, ...this.waiting].filter((item): item is EffectEvent => !!item)
      this.waiting = []
      this.publish(accepted)
      interrupted.forEach(item => this.onFinish(item.id, 'cancelled'))
    } else if (this.snapshot.event) {
      this.waiting.push(accepted)
      this.publish(this.snapshot.event)
    } else this.publish(accepted)
    return true
  }

  finish = (id: string, reason: FinishReason): void => {
    if (this.snapshot.event?.id !== id) return
    this.publish(this.waiting.shift() ?? null)
    this.onFinish(id, reason)
  }

  skip = () => {
    if (this.snapshot.event) this.finish(this.snapshot.event.id, 'skipped')
  }

  cancel = () => {
    const cancelled = [this.snapshot.event, ...this.waiting].filter((item): item is EffectEvent => !!item)
    this.waiting = []
    this.publish(null)
    cancelled.forEach(item => this.onFinish(item.id, 'cancelled'))
  }
}
