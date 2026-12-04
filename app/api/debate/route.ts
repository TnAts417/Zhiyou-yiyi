import {z} from 'zod'
import {serviceError} from '../../../lib/ai'
import {actions,debate} from '../../../lib/debate'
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
  if (['修正','撤回','搁置'].includes(turn.action) && !turn.game.claims.some(c=>c.id===turn.target && c.status==='有效')) {
    return invalid('请选择一条仍有效的已有观点。')
  }
  if (turn.action==='修正' && !turn.replacement) return invalid('请写下修正后的观点。')
  try {
    return Response.json(await debate(turn))
  } catch(error) {
    return serviceError(error)
  }
}
