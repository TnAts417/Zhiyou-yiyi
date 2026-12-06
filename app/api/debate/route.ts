import {z} from 'zod'
import {serviceError,modelSignal,modelConfig} from '../../../lib/ai'
import {actions,debate,reframeOpening} from '../../../lib/debate'
import {activeTargets,opponentTargets} from '../../../lib/game'
import {ContextTooLong} from '../../../lib/debate-context'
import {evidenceRecord,sourceRetryMessage,verifySource} from '../../../lib/source-receipt'
import {gameInput} from '../../../lib/game-input'

const input = z.object({
  game:gameInput, action:z.enum(actions), text:z.string().trim().min(1).max(6000),
  target:z.string().optional(), replacement:z.string().trim().max(6000).optional(),
  cardIds:z.array(z.string()).max(1).default([]),
  actionId:z.string().min(1).max(120).optional(),baseVersion:z.number().int().nonnegative().optional()
})
const invalid = (error:string)=>Response.json({error},{status:400})

export async function POST(request:Request) {
  const signal=modelSignal(request.signal)
  const body=await request.json().catch(()=>null)
  if(body?.opening===true) {
    const saved=gameInput.safeParse(body.game)
    if(!saved.success || saved.data.phase!=='court' || !saved.data.opening) return invalid('当前没有待开场的新辩题。')
    try {return Response.json({text:await reframeOpening(saved.data,signal),mode:modelConfig().mode==='demo'?'模型演示':'真实模型'})}
    catch(error) {return serviceError(error,null)}
  }
  const parsed = input.safeParse(body)
  if (!parsed.success) return invalid('请填写发言并重新提交。')
  const turn = parsed.data
  if(turn.baseVersion!==undefined&&turn.baseVersion!==(turn.game.version??0))return Response.json({error:'庭审状态已变化，请重新确认行动。'},{status:409})
  if (turn.cardIds.some(id=>!turn.game.cards.some(card=>card.id===id))) {
    return invalid('请先在调查中收录证物，再选择要出示的证物。')
  }
  const targets = turn.action==='回应'?activeTargets(turn.game):opponentTargets(turn.game)
  const target = targets.find(claim=>claim.id===turn.target)
  if (turn.game.phase!=='court' || turn.game.opening || ((turn.action!=='回应'||turn.cardIds.length>0||turn.target) && !target)) {
    return invalid('请选择当前争议中的目标论点。')
  }
  try {
    const attachment=turn.game.cards.find(card=>turn.cardIds.includes(card.id))
    if(attachment?.lead)return invalid("请在调查中完成查证后再附证。");
    if(attachment&&(attachment.source!=='demo'||attachment.investigation||attachment.receipt||attachment.id.startsWith('zhihu-'))&&!verifySource(attachment)) return invalid(sourceRetryMessage)
    return Response.json({...await debate({...turn,game:evidenceRecord(turn.game)},signal),actionId:turn.actionId,baseVersion:turn.baseVersion})
  } catch(error) {
    if (error instanceof ContextTooLong) return invalid(error.message)
    return serviceError(error,null)
  }
}
