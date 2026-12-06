import {test} from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
const projectRoot=new URL('../',import.meta.url).href
registerHooks({resolve(specifier,context,next) {
  if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier) && !context.parentURL?.includes('/node_modules/') && context.parentURL?.startsWith(projectRoot)) return next(specifier+'.ts',context)
  return next(specifier,context)
}})
const {begin,opponentTargets,applyMove,activeTargets,editClaim,decide,finishOpening,advance} = await import('../lib/game.ts')
const {buildDebateContext,debateRequest} = await import('../lib/debate-context.ts')
const {POST} = await import('../app/api/debate/route.ts')
const card = {id:'c1',title:'模拟证物',summary:'示例',type:'案例',source:'demo',relevance:'仅限示例'}
const game = {...begin('正方',''),cards:[card]}
const turn = {game,action:'追问',text:'你指三年工资，还是也包括职业经验？',target:opponentTargets(game)[0].id,cardIds:[card.id]}
const request = (value=turn) => new Request('http://localhost/api/debate',{method:'POST',body:JSON.stringify(value)})

test('context preserves current input and only includes evidence actually submitted', () => {
  const context = buildDebateContext(turn)
  assert.equal(context.current.text,turn.text)
  assert.equal(context.current.target.id,turn.target)
  assert.deepEqual(context.current.evidence,[card])
  assert.deepEqual(buildDebateContext({...turn,cardIds:[]}).current.evidence,[])
  const longGame={...game,lines:[...game.lines,...Array.from({length:300},()=>({...game.lines[0],speaker:'user',text:'长'.repeat(300)}))]}
  assert.ok(JSON.stringify(buildDebateContext({...turn,game:longGame})).length<=16000)
  assert.throws(()=>buildDebateContext({...turn,text:'字'.repeat(17000)}),/过长/)
})

test('follow-ups after deepening recall the matching old phrase, evidence or claim version', async t => {
  const keys=['LLM_API_KEY','LLM_MODEL','LLM_BASE_URL']
  const previous=keys.map(key=>process.env[key])
  keys.forEach((key,i)=>process.env[key]=['test','mock','https://example.invalid/v1'][i])
  t.after(()=>keys.forEach((key,i)=>{if(previous[i]===undefined) delete process.env[key];else process.env[key]=previous[i]}))
  const old=begin('正方','我支持混合办公，只要导师能定期答疑。')
  const stance=activeTargets(old).find(c=>c.owner==='user')
  const move={action:'回应',target:stance.id,cardIds:[card.id],text:'这张材料只说明有导师值班的情况。'}
  const proposal={question:'哪些带教任务必须现场观察？',discovery:'分任务比较',quote:move.text}
  const ruling={reason:'这轮只澄清指代。',support:'无需裁定',sustained:false,basisCardIds:[],events:[],proposal:null}
  const answer={dialogue:'我当时的条件是导师固定在岗。',emotion:'neutral',playerClaim:null,opponentClaim:null,question:null,change:null}
  const attached=applyMove({...old,cards:[card]},move,{...ruling,...answer})
  const revised=editClaim(attached,{action:'修正',target:stance.id,text:'按任务调整。',replacement:'我支持固定到岗日带教。'})
  let current=JSON.parse(JSON.stringify(finishOpening(decide(revised,proposal,'接受深化问题'),'高风险操作需要现场观察。')))
  let dialogue, question
  const envelope=data=>Response.json({choices:[{message:{content:JSON.stringify(data)}}]})
  const contexts=[]
  t.mock.method(globalThis,'fetch',async(_url,options)=>{
    const [system,user]=JSON.parse(options.body).messages
    if(system.content.startsWith('你是认知庭审的中立裁判')) return envelope(ruling)
    contexts.push(JSON.parse(user.content))
    return envelope({...answer,dialogue,question})
  })
  for(const [text,kinds,response,pending] of [
    ['你刚才说的那个条件，换到现在还成立吗？',['对席原话'],'导师固定在岗仍有助于现场观察。',null],
    ['上一题那张证，是不是也能说明这一点？',['历史举证'],'这份材料只覆盖有导师值班的情况。',null],
    ['我改观点之前说的那句，你现在还反对吗？',['修正前的玩家观点'],'你之前强调定期答疑，现在改为固定到岗日带教。',null],
    ['刚才那个还算数吗？',['对席原话','历史举证','修正前的玩家观点'],'你指导师在岗这个条件，还是那份值班材料？','你指导师在岗这个条件，还是那份值班材料？'],
    ['我指的是模拟证物。',['历史举证'],'这份材料可用来讨论值班，适用范围有限。',null],
    ['带教期多久再转混合办公合适？',[],'可以在能独立完成操作后再转。',null],
  ]){
    dialogue=response
    question=pending
    const input={game:current,action:'追问',target:opponentTargets(current)[0].id,text,cardIds:[]}
    const projected=debateRequest(input)
    const modelInput=value=>JSON.stringify(buildDebateContext(value),(key,field)=>key==='sourceLine'?undefined:field)
    assert.equal(modelInput(projected),modelInput(input))
    const result=await POST(request(projected))
    assert.equal(result.status,200)
    const context=contexts.at(-1)
    assert.equal(context.topic,proposal.question)
    assert.deepEqual(context.references.map(ref=>ref.kind),kinds)
    assert.deepEqual(context.current.evidence,[])
    assert.ok(JSON.stringify(buildDebateContext(input)).length<=16000)
    if(kinds.length===1&&kinds[0]==='历史举证'){
      assert.equal(context.references[0].target,stance.text)
      assert.equal(context.references[0].cards[0].title,card.title)
    }
    const count=current.lines.length
    current=applyMove(current,input,await result.json())
    assert.equal(current.lines.length,count+3)
    assert.equal(current.question,pending)
  }
  assert.equal(current.lines.find(line=>line.evidence).evidence.target.text,stance.text)
  assert.equal(current.lines.filter(line=>line.evidence).length,1)
  assert.equal(current.claims.find(claim=>claim.id===stance.id).status,'已修正')
})

test('court requests omit unused cards and old exchanges without changing the current source', async()=>{
  const {claimSource}=await import('../lib/game.ts')
  const opening=game.lines[0]
  const older={...opening,topic:'很久以前的话题',text:'旧笔录'.repeat(3000)}
  const oldCard={...card,id:'unused',excerpt:'无关摘录'.repeat(1000)}
  const long={...game,lines:[older,opening],claims:game.claims.map(c=>({...c,sourceLine:1})),cards:[...game.cards,oldCard]}
  const input={...turn,game:long}
  const requestBody=debateRequest(input)
  assert.ok(JSON.stringify(requestBody).length<JSON.stringify(input).length/2)
  assert.deepEqual(requestBody.game.cards,[card])
  assert.equal(claimSource(requestBody.game,opponentTargets(requestBody.game)[0]),opening.text)
  assert.equal(long.lines.length,2)
})

test('scope clarification keeps the pending question until the player answers or changes issue', async t => {
  const keys=['LLM_API_KEY','LLM_MODEL','LLM_BASE_URL']
  const previous=keys.map(key=>process.env[key])
  keys.forEach((key,i)=>process.env[key]=['test','mock','https://example.invalid/v1'][i])
  t.after(()=>keys.forEach((key,i)=>{if(previous[i]===undefined) delete process.env[key];else process.env[key]=previous[i]}))
  const dialogue='两者都包括：工资属于收入，职业经验包括项目经历。两项需要分开比较。'
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({
    choices:[{message:{content:JSON.stringify({dialogue})}}]
  }))
  const move={...turn,cardIds:[]}
  const response=await POST(request(move))
  assert.equal(response.status,200)
  assert.equal(mock.mock.calls.length,1)
  const result=await response.json()
  assert.equal(result.support,'无需裁定')
  assert.equal(result.dialogue,dialogue)
  assert.equal(result.change,null)
  assert.equal(result.reversal,null)
  const resumed=JSON.parse(JSON.stringify(applyMove(game,move,result)))
  assert.deepEqual(resumed.claims,game.claims)
  assert.ok(game.question)
  assert.equal(resumed.question,game.question)
  for(const complex of [
    {...move,action:'异议'}, {...move,cardIds:[card.id]},
    {...move,text:'你凭什么认为三年能换来你所说的这些'},
    {...move,text:'你指工资，还是也包括经验？如果没有数据你能撤回吗？'}
  ]){
    assert.equal((await POST(request(complex))).status,502)
    assert.match(JSON.parse(mock.mock.calls.at(-1).arguments[1].body).messages[0].content,/你是认知庭审的中立裁判/)
  }

  const nextQuestion='怎样判断导师反馈能不能带来研究训练？'
  for(const [action,text,dialogue,question] of [
    ['回应','我会拿导师反馈和独立研究训练来比较。','导师反馈和独立研究训练可以作为比较口径。',null],
    ['追问','你说的工作经验包括独立负责项目吗？我会拿导师反馈和独立研究训练来比较。','包括。导师反馈和独立研究训练也可以纳入对比。'+nextQuestion,nextQuestion],
  ]){
    const inputs=[]
    mock.mock.mockImplementation(async(_url,options)=>{
      const [system,user]=JSON.parse(options.body).messages
      inputs.push(JSON.parse(user.content))
      const content=system.content.startsWith('你是认知庭审的中立裁判')
        ? {reason:'可以按训练方式比较。',support:'无需裁定',basisCardIds:[],sustained:false,events:[],proposal:null}
        : {dialogue,question:'模型另写了一句对白中没有的问题？',emotion:'neutral',playerClaim:null,opponentClaim:null,change:null}
      return Response.json({choices:[{message:{content:JSON.stringify(content)}}]})
    })
    const input={...move,game:resumed,action,text}
    const reply=await POST(request(input))
    assert.equal(reply.status,200)
    assert.equal(inputs.length,2)
    assert.equal(inputs[1].current.question,game.question)
    const answered=applyMove(resumed,input,await reply.json())
    assert.equal(answered.question,question)
    assert.equal(advance(answered).question,advance(game).question)
    assert.notEqual(advance(answered).question,game.question)
  }

  const proposal={question:'怎样比较研究训练？',discovery:'明确比较口径',quote:'研究训练'}
  const deepened=decide(resumed,proposal,'接受深化问题')
  assert.equal(deepened.question,null)
  assert.equal(finishOpening(deepened,'可以比较导师反馈。你更看重哪种反馈？').question,'你更看重哪种反馈？')
})

test('second upstream failure returns an error and no partial turn', async t => {
  const keys=['LLM_API_KEY','LLM_MODEL','LLM_BASE_URL']
  const previous=keys.map(key=>process.env[key])
  keys.forEach((key,i)=>process.env[key]=['test','deepseek-flash','https://api.deepseek.com/v1'][i])
  t.after(()=>keys.forEach((key,i)=>{if(previous[i]===undefined) delete process.env[key];else process.env[key]=previous[i]}))
  const decision={reason:'只澄清范围',support:'无需裁定',events:[],proposal:null,sustained:false,basisCardIds:[]}
  const envelope=data=>Response.json({choices:[{message:{content:JSON.stringify(data)}}]})
  const warn=t.mock.method(console,'warn',()=>{})
  const fetchMock=t.mock.method(globalThis,'fetch',async()=>new Response('',{status:429}))
  fetchMock.mock.mockImplementationOnce(async()=>envelope(decision))
  const response=await POST(request())
  assert.equal(response.status,429)
  assert.equal(warn.mock.calls[0].arguments[0].stage,'对手调用')
  assert.equal(warn.mock.calls[0].arguments[0].kind,'rate_limit')
  assert.ok(Number.isFinite(warn.mock.calls[0].arguments[0].elapsedMs))
  assert.equal(fetchMock.mock.calls.length,2)
  const [judge,opponent]=fetchMock.mock.calls.map(call=>JSON.parse(call.arguments[1].body))
  assert.equal(judge.reasoning_effort,'low')
  assert.equal(opponent.reasoning_effort,undefined)
  assert.equal(fetchMock.mock.calls[0].arguments[1].signal,fetchMock.mock.calls[1].arguments[1].signal)
  assert.deepEqual(Object.keys(await response.json()).sort(),['error','kind'])
})

test('demo logical objection narrows the version with no evidence', async t => {
  const keys=['LLM_API_KEY','LLM_MODEL','LLM_BASE_URL']
  const previous=keys.map(key=>process.env[key])
  keys.forEach(key=>delete process.env[key])
  t.after(()=>keys.forEach((key,i)=>{if(previous[i]!==undefined) process.env[key]=previous[i]}))
  const objection={...turn,action:'异议',text:'三年工资更高，只能说明现金流更好，怎么就更值得？',cardIds:[]}
  const response=await POST(request(objection))
  assert.equal(response.status,200)
  const result=await response.json()
  assert.equal(result.sustained,true)
  assert.equal(result.support,'部分支持')
  assert.equal(result.change.target,turn.target)
  assert.equal(result.change.kind,'限定')
  const narrowed=applyMove(game,objection,result)
  const followUp=await POST(request({...objection,game:narrowed,target:opponentTargets(narrowed)[0].id}))
  assert.equal(followUp.status,200)
  assert.equal((await followUp.json()).change,null)
})

test('rejects nonexistent evidence, question extracted as a claim, and returning a withdrawn claim', async t => {
  const keys=['LLM_API_KEY','LLM_MODEL']
  const previous=keys.map(key=>process.env[key])
  keys.forEach(key=>process.env[key]='mock')
  t.after(()=>keys.forEach((key,i)=>{if(previous[i]===undefined) delete process.env[key];else process.env[key]=previous[i]}))
  const decision={reason:'只澄清范围',support:'无需裁定',events:[],proposal:null,sustained:false,basisCardIds:[]}
  const answer={dialogue:'我撤回原主张。',emotion:'neutral',playerClaim:null,opponentClaim:null,question:null,change:null}
  const envelope=data=>Response.json({choices:[{message:{content:JSON.stringify(data)}}]})
  const outputs=[]
  t.mock.method(globalThis,'fetch',async()=>envelope(outputs.shift()))
  outputs.push({...decision,basisCardIds:['missing']})
  assert.equal((await POST(request())).status,502)
  outputs.push({...decision,proposal:{quote:'从未提交的引文',question:'另一个问题',discovery:'新的发现'}},answer)
  const savedTurn=await POST(request())
  assert.equal(savedTurn.status,200)
  const savedReply=await savedTurn.json()
  assert.equal(savedReply.proposal,null)
  const recorded=applyMove(game,turn,savedReply)
  assert.equal(recorded.lines.length,game.lines.length+3)
  assert.equal(recorded.lines.filter(line=>line.speaker==='user'&&line.text===turn.text).length,1)
  assert.equal(recorded.pending,null)
  outputs.push(decision,{...answer,playerClaim:turn.text})
  assert.equal((await POST(request())).status,502)
  outputs.push(decision,{...answer,change:{target:turn.target,kind:'撤回',quote:null}})
  const withdrawn=await POST(request())
  assert.equal(withdrawn.status,200)
  const updated=applyMove(game,turn,await withdrawn.json())
  assert.equal(opponentTargets(updated).length,0)
  assert.equal(updated.claims[0].status,'已撤回')
  outputs.push(decision,{...answer,dialogue:game.claims[0].text})
  assert.equal((await POST(request({...turn,game:updated,action:'回应',target:undefined,cardIds:[]}))).status,502)
})

test('Phase A saves keep original line-index references and reconstruct the current question', async () => {
  const {gameInput}=await import('../lib/game-input.ts')
  const {targetText,advance}=await import('../lib/game.ts')
  const {question,claims,...old}=game
  const oldTarget='opponent-0'
  const oldOpening=old.lines[0].text
  const reply='工资和经验都考虑。你会优先比较什么？'
  const user={round:1,topic:old.topic,speaker:'user',target:oldTarget,text:'材料只能说明一个例子。',cardIds:['c1']}
  const legacy={...old,phase:'investigation',claims:[],lines:[...old.lines,user,{round:1,topic:old.topic,speaker:'opponent',text:reply}]}
  const oldThird='如果目标岗位接受本科生，是否可以先入行，再用真实工作检验方向？什么情况下你仍会建议先读研？'
  const legacyCase={...legacy.case,issues:legacy.case.issues.map((issue,i)=>
    i===2?{...issue,openings:{...issue.openings,正方:oldThird}}:issue)}
  const stance='我支持先工作。工作能验证方向。'
  const restored=gameInput.parse({...legacy,case:legacyCase,initial:stance,
    claims:[{id:'initial',text:stance,status:'有效',topic:legacy.topic}]})
  assert.equal(restored.claims[0].status,'有效')
  assert.equal(restored.claims[0].sourceLine,-1)
  const third=advance(advance({...restored,phase:'court'}))
  assert.equal(third.round,3)
  assert.match(opponentTargets(third)[0].text,/先入行可以用真实工作检验方向/)
  assert.equal(restored.phase,'investigation')
  assert.equal(restored.question,'你会优先比较什么？')
  assert.deepEqual(restored.lines[1],user)
  assert.equal(targetText(restored,oldTarget),oldOpening)
  assert.equal(targetText(restored,'opponent-88'),'opponent-88')
  assert.deepEqual(gameInput.parse(restored),restored)
  const topic='什么时候读研更值得？'
  const reframed=gameInput.parse({...legacy,topic,round:2,issue:'新辩题的比较条件',
    history:[{decision:'接受逆转',from:legacy.topic,proposal:{question:topic,discovery:'比较具体机会',quote:user.text}}],
    lines:[...legacy.lines,{speaker:'opponent',topic,round:2,text:'就这个新问题，我们先选一个具体的升学和就业机会。哪些信息会改变你的判断？'}]})
  assert.equal(opponentTargets(reframed)[0].text,'就这个新问题，我们先选一个具体的升学和就业机会。')
  assert.equal(reframed.question,'哪些信息会改变你的判断？')
})

test('real-model style output keeps a sourced semicolon claim and ignores a grounded hesitation', async t => {
  const old=process.env.LLM_API_KEY
  const oldModel=process.env.LLM_MODEL
  process.env.LLM_API_KEY='mock'
  process.env.LLM_MODEL='mock'
  t.after(()=>{
    if(old===undefined) delete process.env.LLM_API_KEY;else process.env.LLM_API_KEY=old
    if(oldModel===undefined) delete process.env.LLM_MODEL;else process.env.LLM_MODEL=oldModel
  })
  const statement='先按三年比较机会成本；再比较可验证的长期收益。'
  const fullQuestion='那么，你想先核对哪项收益？'
  const outputs=[
    {reason:'无需裁定。',support:'无需裁定',events:[],proposal:null,sustained:false,basisCardIds:[]},
    {dialogue:statement+fullQuestion,emotion:'thoughtful',playerClaim:'我还没想好',opponentClaim:statement,
      question:'你想先核对哪项收益？',change:null}
  ]
  t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:JSON.stringify(outputs.shift())}}]}))
  const response=await POST(request({...turn,action:'回应',text:'我还没想好，具体怎么比较？',target:undefined,cardIds:[]}))
  assert.equal(response.status,200)
  const result=await response.json()
  assert.equal(result.playerClaim,null)
  assert.equal(result.opponentClaim,statement)
  assert.equal(result.question,fullQuestion)

  const sourced='工资有劳动合同和流水可查，项目经历取决于岗位分工，试错机会取决于行业流动性'
  outputs.push(
    {reason:'无需裁定。',support:'无需裁定',events:[],proposal:null,sustained:false,basisCardIds:[]},
    {dialogue:'我说的收益不是凭空掉下来的：'+sourced+'；因此每个岗位的条件不同。你以哪个行业作为比较基准？',
      emotion:'thoughtful',playerClaim:null,opponentClaim:sourced+'。',question:'你以哪个行业作为比较基准？',change:null}
  )
  const followUp=await POST(request({...turn,text:'你凭什么认为在这三年里可以获得你说的这一切'}))
  assert.equal(followUp.status,200)
  assert.equal((await followUp.json()).opponentClaim,sourced+'；')

  const original=game.claims.find(claim=>claim.id===turn.target).text
  const pending='如果读研，你准备拿什么收益与这些机会比较？'
  const reason='目前缺少同行业三年的薪资、项目经历和岗位流动数据。'
  outputs.push(
    {reason:'无需裁定。',support:'无需裁定',events:[],proposal:null,sustained:false,basisCardIds:[]},
    {dialogue:reason+original+pending,emotion:'thoughtful',playerClaim:null,opponentClaim:original,question:pending,change:null}
  )
  const objection={...turn,action:'异议',text:'你凭什么认为三年能换来你所说的这些',cardIds:[]}
  const objectionResponse=await POST(request(objection))
  assert.equal(objectionResponse.status,200)
  const accepted=await objectionResponse.json()
  assert.equal(accepted.sustained,false)
  assert.equal(accepted.opponentClaim,null)
  assert.equal(applyMove(game,objection,accepted).claims.length,game.claims.length)
  assert.equal(accepted.dialogue,reason+original+pending)

  const clarification='我并未主张这三年必然优于读研，只是说它是读研必须拿来比较的机会成本。'
  const withClarification=reason+'另外，'+clarification
  outputs.push(
    {reason:'尚无充分数据。',support:'无需裁定',events:[],proposal:null,sustained:false,basisCardIds:[]},
    {dialogue:withClarification,emotion:'thoughtful',playerClaim:null,opponentClaim:clarification,question:null,change:null}
  )
  const clarificationResponse=await POST(request(objection))
  assert.equal(clarificationResponse.status,200)
  const recorded=await clarificationResponse.json()
  assert.equal(recorded.opponentClaim,null)
  assert.equal(recorded.dialogue,withClarification)

  const unaligned='依据是就业市场的一般观察，我目前没有提交材料。'
  const spoken='依据是就业市场的一般观察，我目前没有提交材料：缺少行业薪酬和流动数据。'
  outputs.push(
    {reason:'尚无充分数据。',support:'无需裁定',events:[],proposal:null,sustained:false,basisCardIds:[]},
    {dialogue:spoken,emotion:'thoughtful',playerClaim:null,opponentClaim:unaligned,question:null,change:null}
  )
  const withUnalignedClaim=await POST(request(objection))
  assert.equal(withUnalignedClaim.status,200)
  assert.equal((await withUnalignedClaim.json()).opponentClaim,null)

  const rulingForRecovery={reason:'比较条件不足。',support:'部分支持',events:[],proposal:null,sustained:true,basisCardIds:[]}
  const narrowedFromDialogue='先工作可能改善短期现金流，长期价值取决于具体岗位与研究项目的可比训练'
  const explicit='我接受比较上的漏洞；我将主张限定为“'+narrowedFromDialogue+'”。你怎么看？'
  const responseWithoutQuote={dialogue:explicit,emotion:'thoughtful',playerClaim:null,opponentClaim:null,question:'你怎么看？',
    change:{target:turn.target,kind:'限定'}}
  for(const change of [responseWithoutQuote.change,{...responseWithoutQuote.change,quote:null}]){
    outputs.push(rulingForRecovery,{...responseWithoutQuote,change})
    const recovered=await POST(request(objection))
    assert.equal(recovered.status,200)
    const next=applyMove(game,objection,await recovered.json())
    assert.equal(opponentTargets(next)[0].text,narrowedFromDialogue)
    assert.equal(opponentTargets(next)[0].previousId,turn.target)
  }

  for(const change of [{...responseWithoutQuote.change,target:'unrelated'}, {...responseWithoutQuote.change,quote:'捏造的新论点。'}]){
    outputs.push(rulingForRecovery,{...responseWithoutQuote,change})
    assert.equal((await POST(request(objection))).status,502)
  }
  outputs.push(rulingForRecovery,{...responseWithoutQuote,dialogue:'我愿意收窄，但需要再调查。',question:null})
  assert.equal((await POST(request(objection))).status,502)
  outputs.push(rulingForRecovery,{...responseWithoutQuote,dialogue:explicit.replace('你怎么看？','我把主张限定为「先比较岗位培训」。'),question:null})
  assert.equal((await POST(request(objection))).status,502)

  const noSourceChange={dialogue:reason,emotion:'thoughtful',playerClaim:null,opponentClaim:null,question:null,
    change:{target:turn.target,kind:'限定',quote:'三年工作通常能带来试错机会。'}}
  const structuredEvent={type:'求证者',note:'请求说明依据'}
  const judge={reason:'缺少数据。',support:'无需裁定',events:[structuredEvent,'求证者：要求说明依据','追问对方主张依据'],proposal:null,sustained:false,basisCardIds:[]}
  outputs.push(judge,{...noSourceChange,change:null})
  const ordinary=await POST(request(objection))
  assert.equal(ordinary.status,200)
  assert.deepEqual((await ordinary.json()).events,[])

  const warn=t.mock.method(console,'warn',()=>{})
  outputs.push(judge,noSourceChange)
  assert.equal((await POST(request(objection))).status,502)
  assert.equal(warn.mock.calls[0].arguments[0].stage,'结果校验')
  assert.equal(warn.mock.calls[0].arguments[0].reason,'claim_change')

  for (const [open,close] of [['',''],['“','”']]) {
    const narrowed='三年工作通常可带来收入，但具体幅度需另行证明。'
    outputs.push(
      {reason:'尚无充分数据。',support:'无需裁定',events:[],proposal:null,sustained:false,basisCardIds:[]},
      {dialogue:'我把原主张限定为：'+open+narrowed+close,emotion:'thoughtful',playerClaim:null,opponentClaim:null,
        question:null,change:{target:turn.target,kind:'限定',quote:narrowed}}
    )
    const narrowedResponse=await POST(request(objection))
    assert.equal(narrowedResponse.status,200)
    const updated=applyMove(game,objection,await narrowedResponse.json())
    assert.equal(opponentTargets(updated)[0].previousId,turn.target)
    assert.equal(opponentTargets(updated)[0].text,narrowed)
  }
})

test('conceding survives reload and retry and appears in the verdict', async t => {
  const old=Object.fromEntries(['LLM_API_KEY','LLM_MODEL','LLM_BASE_URL'].map(key=>[key,process.env[key]]))
  for(const key of Object.keys(old)) delete process.env[key]
  t.after(()=>{
    for(const [key,value] of Object.entries(old)) if(value!==undefined) process.env[key]=value
  })
  const {closeCase}=await import('../lib/game.ts')
  const {gameInput}=await import('../lib/game-input.ts')
  const {POST:verdict}=await import('../app/api/verdict/route.ts')
  const report=async game=>{
    const response=await verdict(new Request('http://localhost/api/verdict',{method:'POST',body:JSON.stringify({game,finalView:game.finalView})}))
    assert.equal(response.status,200)
    return response.json()
  }
  const frozen=closeCase(game,'  想进一步调查  ',true)
  assert.equal(frozen.phase,'closing')
  assert.equal(frozen.conceded,true)
  assert.equal(frozen.finalView,'想进一步调查')
  assert.equal(frozen.lines,game.lines)
  assert.equal(frozen.claims,game.claims)
  const restored=gameInput.parse(JSON.parse(JSON.stringify(frozen)))
  assert.equal(closeCase(restored,restored.finalView,false).conceded,true)
  assert.match((await report(restored)).summary,/玩家主动认输/)
  assert.doesNotMatch((await report(closeCase(game,'',false))).summary,/认输/)
})

test('conditional stances survive a missed extraction and remain traceable after revision', async t=>{
  const keys=['LLM_API_KEY','LLM_MODEL','LLM_BASE_URL']
  const saved=keys.map(key=>process.env[key])
  keys.forEach((key,i)=>process.env[key]=['mock','mock','https://example.invalid/v1'][i])
  t.after(()=>keys.forEach((key,i)=>{if(saved[i]===undefined)delete process.env[key];else process.env[key]=saved[i]}))
  const {editClaim}=await import('../lib/game.ts')
  const judge={reason:'记录本次发言。',support:'无需裁定',events:[],proposal:null,sustained:false,basisCardIds:[]}
  const reply={dialogue:'我理解这个比较条件。',emotion:'thoughtful',playerClaim:null,opponentClaim:null,question:null,change:null}
  const queue=[]
  const fetchMock=t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:JSON.stringify(queue.shift())}}]}))
  let current=game
  async function submit(text,options={}){
    const move={game:current,action:'回应',text,target:'',cardIds:[],...options}
    queue.push(judge,reply)
    const res=await POST(request(move))
    assert.equal(res.status,200)
    current=applyMove(current,move,await res.json())
  }
  for(const text of ['我想核实现场演示能否只靠一个完整流程。','我主张先核实现场演示能否只靠一个完整流程。','你说的核心流程具体是哪一步？','我先确认试用期目标，我再选择是否跳槽。','你说「我支持先上线关键功能」，我只是复述。']){
    await submit(text)
    assert.equal(current.lines.at(-3).text,text)
    assert.equal(current.claims.filter(claim=>claim.owner==='user').length,0)
  }
  const stance='三周内只要能演示一个完整的核心流程，我支持首版只做关键功能。'
  await submit(stance)
  const claim=current.claims.find(item=>item.owner==='user')
  assert.equal(claim?.text,stance)
  assert.equal(current.lines.at(-3).text,stance)
  await submit(stance)
  assert.equal(current.claims.filter(item=>item.owner==='user').length,1)
  await submit('这张材料说明核心功能的范围。',{target:claim.id,cardIds:[card.id]})
  const replacement='我支持首版只做关键功能，但新用户必须能独立走完核心流程。'
  current=editClaim(current,{action:'修正',target:claim.id,text:'增加使用条件。',replacement,cardIds:[]})
  assert.ok(current.claims.some(item=>item.previousId===claim.id&&item.text===replacement))
  assert.equal(current.lines.find(line=>line.evidence)?.evidence.target.text,stance)
  const {POST:verdict}=await import('../app/api/verdict/route.ts')
  queue.push({庭审摘要:'已修正观点。',双方共识:[],仍有分歧:[],条件化结论:[],待调查的问题:[]})
  assert.equal((await verdict(request({game:current,finalView:''}))).status,200)
  const payload=JSON.parse(fetchMock.mock.calls.at(-1).arguments[1].body)
  const [used]=JSON.parse(payload.messages[1].content).实际举证
  assert.equal(used.目标,stance)
  assert.equal(used.证物[0].标题,card.title)
})

test('objection rulings cannot grant a reversal by quoting only the player’s inference', async t=>{
  const keys=['LLM_API_KEY','LLM_MODEL','LLM_BASE_URL']
  const saved=keys.map(key=>process.env[key])
  keys.forEach((key,i)=>process.env[key]=['mock','mock','https://example.invalid/v1'][i])
  t.after(()=>keys.forEach((key,i)=>{if(saved[i]===undefined)delete process.env[key];else process.env[key]=saved[i]}))
  const assertion='每个人少上一天班，必然导致客户有一天无人响应。'
  const conditional='连续服务岗位如果排班不够，四天制可能压缩工时。'
  const clarification='我比较的是团队覆盖，不是个人出勤天数。'
  const queue=[]
  t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:JSON.stringify(queue.shift())}}]}))
  for(const original of [conditional,assertion]){
    const start={...game,claims:[{...game.claims[0],text:original}],lines:[{...game.lines[0],text:original+clarification}]}
    const text='轮休可以错开，个人少上一天不等于团队少覆盖一天。'
    const valid=original===assertion
    const reply={dialogue:valid?'我承认轮休错开时，不能从个人工时减少推出客户响应减少。':clarification,emotion:'thoughtful',playerClaim:null,opponentClaim:null,question:null,change:null}
    queue.push({reason:'对手原话「'+assertion+'」忽略了错峰排班。',support:'得到支持',events:[],proposal:null,sustained:true,basisCardIds:[]},
      {...reply,reversal:{reason:'忽略了错峰排班。',quote:text,concession:reply.dialogue,basisCardIds:[]}})
    const move={...turn,game:start,action:'异议',text,cardIds:[]}
    const res=await POST(request(move))
    assert.equal(res.status,200)
    const result=await res.json()
    assert.equal(result.sustained,valid)
    const next=applyMove(start,move,result)
    assert.equal(next.lines.length,start.lines.length+3)
    assert.equal(next.claims[0].text,original)
    assert.equal(next.lines.at(-3).reversal?.target.text,valid?assertion:undefined)
  }
})

test('V2 actions attach evidence to one turn and keep reversal separate from reframe', async t => {
  const keys=['LLM_API_KEY','LLM_MODEL','LLM_BASE_URL']
  const saved=keys.map(key=>process.env[key])
  keys.forEach((key,i)=>process.env[key]=['mock','mock','https://example.invalid/v1'][i])
  t.after(()=>keys.forEach((key,i)=>{if(saved[i]===undefined) delete process.env[key];else process.env[key]=saved[i]}))
  const outputs=[]
  t.mock.method(globalThis,'fetch',async()=>{
    const value=outputs.shift()
    return value instanceof Response?value:Response.json({choices:[{message:{content:JSON.stringify(value)}}]})
  })
  const text='现金流不能证明总体价值。'
  const concession='我承认短期现金流不足以证明总体价值。'
  const baseJudge={reason:'对手原话「三年能换来收入」；现金流只反映一部分。',support:'部分支持',events:[],proposal:null,sustained:true,basisCardIds:[]}
  const baseReply={dialogue:concession,emotion:'thoughtful',playerClaim:null,opponentClaim:null,question:null,change:null}
  const proposal={discovery:'评价维度不同',question:'哪些工作条件影响比较？',quote:text}
  const reversal={reason:'击破了从现金流到整体价值的推论。',quote:text,concession,basisCardIds:[]}

  for(const action of ['回应','追问','异议']) {
    for(const cardIds of [[],[card.id]]) {
      outputs.push(baseJudge,baseReply)
      const move={...turn,action,text,cardIds}
      const response=await POST(request(move))
      assert.equal(response.status,200)
      const next=applyMove(game,move,await response.json())
      assert.equal(next.lines.length,game.lines.length+3)
      assert.equal(next.lines.at(-3).action,action)
      assert.equal(next.lines.at(-3).evidence?.target.id,cardIds.length?turn.target:undefined)
      assert.equal(next.round,game.round)
    }
  }
  for(const breakout of [null,reversal]) {
    for(const reframe of [null,proposal]) {
      outputs.push({...baseJudge,proposal:reframe},{...baseReply,reversal:breakout})
      const move={...turn,action:'异议',text,cardIds:[]}
      const response=await POST(request(move))
      assert.equal(response.status,200)
      const next=applyMove(game,move,await response.json())
      assert.equal(!!next.lines.at(-3).reversal,!!breakout)
      assert.equal(!!next.pending,!!reframe)
      assert.equal(next.topic,game.topic)
    }
  }
  const objection={...turn,action:'异议',text,cardIds:[]}
  const polite='你说得也有道理。'
  outputs.push(baseJudge,{...baseReply,dialogue:polite,reversal:{...reversal,concession:polite}})
  const acknowledged=await POST(request(objection))
  assert.equal(acknowledged.status,200)
  assert.equal((await acknowledged.json()).reversal,null)

  outputs.push({...baseJudge,sustained:false},{...baseReply,reversal})
  const insufficient=await POST(request(objection))
  assert.equal(insufficient.status,200)
  assert.equal((await insufficient.json()).reversal,null)

  const narrowed='只有具备项目岗位和带教时，三年工作才更可能积累项目经验。'
  for(const kind of ['限定','撤回']) {
    const withdrawn='我撤回先工作的结论，因为还没有对照两边的机会。'
    const dialogue=kind==='限定'?concession+narrowed:withdrawn
    outputs.push(baseJudge,{...baseReply,dialogue,change:{target:turn.target,kind,quote:kind==='限定'?narrowed:null}})
    const response=await POST(request(objection))
    assert.equal(response.status,200)
    const next=applyMove(game,objection,await response.json())
    assert.equal(next.lines.at(-3).reversal.concession,kind==='限定'?narrowed:withdrawn)
    assert.equal(next.claims.find(claim=>claim.id===turn.target).status,kind==='限定'?'已限定':'已撤回')
  }

  outputs.push(baseJudge,{...baseReply,reversal:{...reversal,basisCardIds:[card.id]}})
  const unsupported=await POST(request({...turn,action:'异议',text,cardIds:[]}))
  assert.equal((await unsupported.json()).reversal,null)
  assert.equal((await POST(request({...turn,action:'举证'}))).status,400)

  const {decide,finishOpening}=await import('../lib/game.ts')
  const {gameInput}=await import('../lib/game-input.ts')
  const pending={...game,pending:proposal}
  for(const decision of ['保留原辩题','暂时搁置']){
    const next=decide(pending,proposal,decision)
    assert.equal(next.topic,game.topic)
    assert.equal(next.pending,null)
  }
  const accepted=gameInput.parse(decide(pending,proposal,'接受深化问题','反方'))
  assert.equal(accepted.round,game.round)
  assert.equal(accepted.opening,true)
  const openingRequest=()=>request({game:accepted,opening:true})
  outputs.push(new Response(null,{status:429}))
  assert.equal((await POST(openingRequest())).status,429)
  assert.equal(accepted.history.at(-1).decision,'接受深化问题')
  outputs.push({text:'需要比较具体的岗位经历。哪些因素更重要？'})
  const opening=await POST(openingRequest())
  assert.equal(opening.status,200)
  const next=finishOpening(accepted,(await opening.json()).text)
  assert.equal(next.round,game.round+1)
  assert.equal(next.claims.at(-1).topic,proposal.question)
  assert.equal(next.claims[0].topic,game.topic)
})

test('清楚追问可在快速庭审获成就，重复提名只记录一次',async t=>{
  const keys=['LLM_API_KEY','LLM_MODEL','LLM_BASE_URL']
  const previous=keys.map(key=>process.env[key])
  keys.forEach((key,i)=>process.env[key]=['test','mock','https://example.invalid/v1'][i])
  t.after(()=>keys.forEach((key,i)=>{if(previous[i]===undefined)delete process.env[key];else process.env[key]=previous[i]}))
  const fetch=t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:JSON.stringify({
    dialogue:'我也包括职业经验。',events:['发现者','开放思考者','求证者']
  })}}]}))
  const move={...turn,cardIds:[]}
  const result=await (await POST(request(move))).json()
  assert.equal(fetch.mock.callCount(),1)
  assert.equal(result.support,'无需裁定')
  assert.deepEqual(result.events,['发现者','开放思考者'])
  const saved=applyMove(game,move,result)
  assert.deepEqual(applyMove(saved,move,result).events,saved.events)
  const discovered=applyMove(game,move,{...result,events:['发现者']})
  assert.deepEqual(applyMove(discovered,move,result).events,discovered.events)
  assert.match(saved.events[0].reason,/你追问了.*职业经验/)
})

test('核验通过的证言卡可获得求证者，仅收录不算',async t=>{
  const {signSource,signInvestigationCard}=await import('../lib/source-receipt.ts')
  const env={LLM_API_KEY:'test',LLM_MODEL:'mock',LLM_BASE_URL:'https://example.invalid/v1',SOURCE_RECEIPT_SECRET:'test'}
  const previous=Object.fromEntries(Object.keys(env).map(key=>[key,process.env[key]]))
  Object.assign(process.env,env)
  t.after(()=>Object.entries(previous).forEach(([key,value])=>{if(value===undefined)delete process.env[key];else process.env[key]=value}))
  const source=signSource({id:'zhihu-1',title:'岗位见闻',source:'zhihu',type:'回答',url:'https://www.zhihu.com/question/1',excerpt:'我在岗位中得到带教。',summary:'带教',relevance:''},'test')
  const testimony=signInvestigationCard({id:'zhihu-testimony-1',title:'岗位见闻',source:'zhihu',type:'证言卡',summary:source.excerpt,relevance:'',
    investigation:{kind:'testimony',goal:'了解带教',details:[],sources:[{card:source,quote:source.excerpt}]}},'test')
  const hearing={...game,cards:[testimony]}
  let requests=0
  t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:JSON.stringify(requests++%2===0?
    {reason:'材料补充了带教情况。',support:'无需裁定',events:['求证者'],proposal:null,sustained:false,basisCardIds:[]}:
    {dialogue:'确实可以比较带教安排。',emotion:'thoughtful',playerClaim:null,opponentClaim:null,question:null,change:null})}}]}))
  const move={...turn,game:hearing,action:'回应',text:'这段证言提供了一个有带教的岗位例子。',cardIds:[testimony.id]}
  const attached=await (await POST(request(move))).json()
  assert.deepEqual(applyMove(hearing,move,attached).events.map(e=>e.name),['求证者'])
  const without={...move,cardIds:[],text:'有道理。'}
  const unattached=await (await POST(request(without))).json()
  assert.deepEqual(applyMove(hearing,without,unattached).events,[])
})
