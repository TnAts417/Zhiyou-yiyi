import type {Game, Reply} from '../../types'
import type {Move} from '../../lib/game'
import type {EffectEvent} from './effect-config'

/** Called ONLY after the existing request identity check and applyMove commit. */
export function effectForMove(id: string, game: Game, move: Move, reply: Reply): EffectEvent | null {
  if (game.phase !== 'court' || !move.text.trim()) return null
  const validTarget = game.lines.some((line, index) => move.target === 'opponent-' + index
    && line.speaker === 'opponent' && line.round === game.round && line.topic === game.topic)
  if (!validTarget) return null
  if (move.action === '异议' && reply.sustained === true) return {id, kind:'objection'}
  if (move.action === '追问') return {id, kind:'press'}
  if (move.action === '举证' && move.cardIds.length > 0
    && move.cardIds.every(cardId => game.cards.some(card => card.id === cardId))) return {id, kind:'present'}
  return null
}

/** Uses the committed before/after state; a candidate or a rejected decision never plays. */
export function effectForDecision(id: string, before: Game, after: Game, decision: string): EffectEvent | null {
  const proposal = before.pending
  if (before.phase !== 'court' || after.phase !== 'court' || decision !== '接受逆转' || !proposal
    || !proposal.quote.trim() || !proposal.discovery.trim() || !proposal.question.trim()
    || proposal.question === before.topic || after.topic !== proposal.question
    || after.history.length !== before.history.length + 1
    || after.history.at(-1)?.decision !== '接受逆转') return null
  return {id, kind:'reversal'}
}
