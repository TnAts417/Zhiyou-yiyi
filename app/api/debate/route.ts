import {z} from 'zod'
import {serviceError} from '../../../lib/ai'
import {actions,debate} from '../../../lib/debate'
import {opponentTargets} from '../../../lib/game'
import {gameInput} from '../../../lib/game-input'

const input = z.object({
  game:gameInput, action:z.enum(actions), text:z.string().trim().min(1).max(6000),
  target:z.string().optional(), replacement:z.string().trim().max(6000).optional(),
  cardIds:z.array(z.string()).default([])
})
const invalid = (error:string)=>Response.json({error},{status:400})

export async function POST(request:Request) {
  const parsed = input.safeParse(await request.json().catch(()=>null))
  if (!parsed.success) return invalid('请填写发言并重新提交。')
  const turn = parsed.data
  if (turn.action==='举证' && (!turn.cardIds.length || turn.cardIds.some(id=>!turn.game.cards.some(card=>card.id===id)))) {
    return invalid('请先在调查中收录证物，再选择要出示的证物。')
  }
  const target = opponentTargets(turn.game).find(claim=>claim.id===turn.target)
  if (turn.game.phase!=='court' || (turn.action!=='回应' && !target)) {
    return invalid('请选择当前争议中的目标论点。')
  }
  turn.game.cards = turn.game.cards.filter(card =>
    (turn.action==='举证' && turn.cardIds.includes(card.id))
    || turn.game.lines.some(line=>line.cardIds?.includes(card.id)))
  try {
    return Response.json(await debate({...turn,target:target?.text}))
  } catch(error) {
    return serviceError(error)
  }
}
