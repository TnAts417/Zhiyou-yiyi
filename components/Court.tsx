'use client'
import {useEffect,useRef,useState} from 'react'
import type {Side} from '../lib/case'
import type {Card,Game,Line,Reply,Verdict} from '../types'
import {begin,advance,applyMove,closeCase,decide,finishOpening,reframeLabel,editClaim,edits,emptyMove,activeTargets,opponentTargets,targetText,type Move} from '../lib/game'
import {z} from 'zod'
import {gameInput} from '../lib/game-input'
import Opening from './Opening'
import Scene from './Scene'
import Investigation from './Investigation'
import EvidenceRoom,{Evidence} from './EvidenceRoom'
import {recordSearch,searchStamp,searchHistorySchema,searchWorkspaceSchema,type SearchHistory,type SearchWorkspace} from '../lib/search-history'

const key='zhiyou-court-v2'
const localSave=z.object({game:gameInput,draft:z.object({
  action:z.string(),text:z.string(),target:z.string(),replacement:z.string(),cardIds:z.array(z.string()),
}),final:z.string(),searchHistory:searchHistorySchema.optional(),workspace:searchWorkspaceSchema.optional(),room:z.boolean().optional()})
const badges=['发现者','求证者','自省者','开放思考者']
const labels:Record<string,string>={user:'我方',opponent:'闻砚',judge:'庭审记录官'}
async function post<T>(path:string,body:unknown,signal:AbortSignal):Promise<T>{
  const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.any([signal,AbortSignal.timeout(45000)])})
  const data=await res.json().catch(()=>({}))
  if(!res.ok)throw new Error(data.error||'请求失败，请重试。')
  return data
}
type ReplyTiming = {line:Line; started:number; received:number; first?:number; done?:boolean}

function Speech({value,timing}:{value:string;timing?:ReplyTiming}){
  const [n,set]=useState(0)
  useEffect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches){set(value.length);return}
    const id=setInterval(()=>set(k=>{if(k+3>=value.length)clearInterval(id);return k+3}),28)
    return ()=>clearInterval(id)},[value])
  const showing=n>0, complete=n>=value.length
  useEffect(()=>{
    if(!timing||timing.done||!showing)return
    const frame=requestAnimationFrame(()=>{
      const now=performance.now()
      timing.first??=now
      if(!complete)return
      timing.done=true
      console.info('庭审显示耗时',{
        clickToReplyMs:Math.round(timing.received-timing.started),
        replyToFirstTextMs:Math.round(timing.first-timing.received),
        firstToFullTextMs:Math.round(now-timing.first),characters:value.length
      })
    })
    return ()=>cancelAnimationFrame(frame)
  },[timing,showing,complete,value.length])
  return <div className="dialogue"><small>对席律师 · 闻砚</small><p aria-label={value}>{value.slice(0,n)}</p>{n<value.length&&<button onClick={()=>set(value.length)}>显示全文</button>}</div>
}
export default function Court({mode}:{mode:string}){
  const [g,save]=useState<Game|null>(null)
  const [home,setHome]=useState(true),[panel,setPanel]=useState('')
  const [room,setRoom]=useState(false)
  const [searchHistory,setSearchHistory]=useState<SearchHistory>()
  const [workspace,setWorkspace]=useState<SearchWorkspace>()
  const [nextSide,setNextSide]=useState<Side>('正方')
  const [draft,setDraft]=useState<Move>(emptyMove)
  const {action,text,target,replacement,cardIds:ids}=draft
  const [busy,wait]=useState(false),[err,error]=useState(''),[flash,signal]=useState('')
  const [final,reflect]=useState(''),[notice,setNotice]=useState('')
  const request=useRef<AbortController|null>(null)
  const replyTiming=useRef<ReplyTiming|undefined>(undefined)

  useEffect(()=>{
    try {
      const stored=localStorage.getItem(key)
      if(!stored){
        if(localStorage.getItem('zhiyou-court-v1'))setNotice('旧编程案的存档已保留。消失的三年需要新开一场。')
        return
      }
      const parsed=localSave.safeParse(JSON.parse(stored))
      if(!parsed.success){setNotice('无法读取上一次探索，可以开始新案。');return}
      save(parsed.data.game)
      const previous=parsed.data.draft
      const move={...previous,action:previous.action==='举证'?'回应':previous.action,cardIds:previous.cardIds.slice(0,1)}
      const legacy=/^opponent-(\d+)$/.exec(move.target)
      const opening=legacy && parsed.data.game.claims.find(c=>c.id==='opening-'+legacy[1])
      setDraft(opening?{...move,target:opening.id}:move)
      reflect(parsed.data.final)
      setSearchHistory(parsed.data.searchHistory)
      setWorkspace(parsed.data.workspace)
      setRoom(!!parsed.data.room)
    } catch {setNotice('无法读取本机存档，可以开始新案。')}
  },[])
  useEffect(()=>{
    if(g)try{localStorage.setItem(key,JSON.stringify({game:g,draft,final,searchHistory,workspace,room}))}
    catch{setNotice('本机无法保存，刷新后可能丢失进度。')}
  },[g,draft,final,searchHistory,workspace,room])
  useEffect(()=>()=>request.current?.abort(),[])
  useEffect(()=>{if(flash){const id=setTimeout(()=>signal(''),2600);return ()=>clearTimeout(id)}},[flash])

  function cancel(){
    const active=request.current
    replyTiming.current=undefined
    request.current=null
    active?.abort()
    wait(false)
    error('')
  }
  function resetInput(){setDraft(emptyMove);error('')}
  if(home||!g)return <Opening notice={notice} resume={g?()=>setHome(false):undefined} onStart={(side,initial,prepared)=>{
    cancel();resetInput();setPanel('');setRoom(false);setSearchHistory(prepared?.history);setWorkspace(undefined);signal('');reflect('');
    save({...begin(side,initial,prepared?.result.definition),discussion:prepared?.result.discussion});setHome(false)
  }}/>

  const game=g
  const opponents=opponentTargets(game)
  const targets=action==='回应'?[...opponents,...activeTargets(game).filter(c=>c.owner==='user')]:opponents
  const showTarget=!edits.includes(action)&&(action!=='回应'||ids.length>0||!!target)
  const reversals=game.lines.filter(line=>line.reversal)
  const spokenLine=game.lines.findLast(l=>l.round===game.round&&l.topic===game.topic&&l.speaker==='opponent')
  const rival=spokenLine?.text||''
  const ruling=game.lines.findLast(l=>l.round===game.round&&l.speaker==='judge')
  const current=game.claims.filter(c=>c.owner==='user'&&c.topic===game.topic&&c.status==='有效')
  const edit=edits.includes(action)
  const selectable=edit?current:targets
  const selectedTarget=target||(edit?current.at(-1)?.id:targets[0]?.id)||''
  const validTarget=selectable.some(c=>c.id===selectedTarget)
  const disabled=edit
    ? !validTarget||(action==='修正'&&!replacement.trim())
    : !text.trim()||(showTarget&&!validTarget)

  async function send(){
    if(request.current||disabled||game.phase!=='court')return
    const started=performance.now()
    const move={...draft,text:text.trim(),replacement:replacement.trim(),target:edit||showTarget?selectedTarget:'',cardIds:edit?[]:ids}
    if(edit){save(editClaim(game,move));resetInput();return}
    const active=new AbortController()
    request.current=active
    wait(true);error('')
    try {
      const reply=await post<Reply>('debate',{game,...move},active.signal)
      if(request.current!==active)return
      const received=performance.now()
      const next=applyMove(game,move,reply)
      replyTiming.current={line:next.lines[next.lines.length-1],started,received}
      save(next)
      resetInput()
      if(reply.reversal) setPanel('逆转突破')
      const award=next.events.slice(game.events.length).map(e=>e.name).join(' · ')
      signal([reply.sustained&&action==='异议'?'异议成立':'',award&&'探索印记 · '+award].filter(Boolean).join('  /  '))
    } catch(e){
      if(request.current===active) {
        const message=e instanceof Error&&e.name!=='TimeoutError'?e.message:'庭审请求超时。'
        error(message+' 草稿和选证已保留，可以重新提交。')
      }
    } finally {
      if(request.current===active){request.current=null;wait(false)}
    }
  }
  function pause(){
    cancel()
    setDraft({...draft,target:edit||showTarget?selectedTarget:target})
    setWorkspace(undefined)
    save({...game,phase:'investigation'})
  }
  async function openNewTopic(next:Game) {
    if(request.current)return
    const active=new AbortController()
    request.current=active
    wait(true);error('')
    try {
      const opening=await post<{text:string}>('debate',{game:next,opening:true},active.signal)
      if(request.current===active)save(finishOpening(next,opening.text))
    } catch(e) {
      if(request.current===active)error(e instanceof Error?e.message:'新辩题开场失败，请重试。')
    } finally {
      if(request.current===active){request.current=null;wait(false)}
    }
  }
  const conceding=game.phase==='closing'?!!game.conceded:panel==='认输'

  async function finish(){
    if(request.current)return
    const active=new AbortController()
    request.current=active
    wait(true);error('')
    const frozen=closeCase(game,final,conceding)
    save(frozen)
    try {
      const verdict=await post<Verdict>('verdict',{game:frozen,finalView:frozen.finalView},active.signal)
      if(request.current!==active)return
      save({...frozen,verdict,phase:'verdict'});setPanel('')
    } catch(e){
      if(request.current===active)error(e instanceof Error&&e.name!=='TimeoutError'?e.message:'结案请求超时，请重试。')
    } finally {
      if(request.current===active){request.current=null;wait(false)}
    }
  }
  function changeAction(next:string){
    const nextTargets=next==='回应'?activeTargets(game):opponents
    setDraft({...draft,action:next,target:edits.includes(next)?current.at(-1)?.id||'':nextTargets.some(c=>c.id===target)?target:''})
    error('')
  }
  function leaveCourt(){cancel();setPanel('');setHome(true)}
  function startClosing(next:'结案'|'认输'){cancel();setPanel(next)}
  function openRoom(){
    if(game.phase==='court'){
      cancel()
      if(showTarget)setDraft({...draft,target:selectedTarget})
    }
    setRoom(true)
  }
  function collect(card:Card){
    save(latest=>latest&&({...latest,cards:[...latest.cards.filter(item=>item.id!==card.id),card]}))
  }
  const verdict=game.verdict
  return <main className="game-shell">
    <header className="topbar"><strong className="brand">知有异议</strong><span className="tag">{mode} · 证据演示</span><nav className="toolbar"><button onClick={leaveCourt}>案件大厅</button>{game.phase==='court'&&<><button disabled={room} onClick={openRoom}>证物管理室</button><button disabled={busy||room} onClick={()=>setPanel('档案')}>探索档案</button><button disabled={room} onClick={()=>startClosing('认输')}>我认输</button></>}{(game.phase==="court"||game.phase==="investigation")&&<button disabled={room} onClick={()=>startClosing('结案')}>结束探索</button>}</nav></header>{notice&&<p role="status">{notice}</p>}
    {room&&<EvidenceRoom game={game} history={searchHistory} selected={ids[0]} target={selectedTarget?targetText(game,selectedTarget):''}
      action={!edit&&!game.opening&&(text.trim()||ids.length)?action:undefined} from={game.phase}
      onBack={()=>setRoom(false)} onCollect={collect} onSelect={id=>setDraft({...draft,target:target||(id?selectedTarget:''),cardIds:id?[id]:[]})}
      onRemove={id=>{save({...game,cards:game.cards.filter(card=>card.id!==id)});if(ids.includes(id))setDraft({...draft,cardIds:[]})}}/>}
    {game.phase==='investigation' ? <div hidden={room}><Investigation
      game={game}
      action={action}
      target={target?targetText(game,target):opponents[0]?.text||rival}
      question={text||game.question||''}
      onBack={()=>save({...game,phase:'court'})}
      onCollect={collect}
      workspace={workspace} onWorkspace={setWorkspace} onRoom={openRoom}
      onSearch={(query,cards,error)=>{
        const stamp=searchStamp()
        setSearchHistory(history=>recordSearch(history,query,cards,stamp,error))
      }}
    /></div> : room?null:
    game.phase==='closing'?null:
    game.phase==='verdict'&&verdict?<section className="report"><small>知有异议　·　结案文书</small><h1>认知判决书</h1><p>{verdict.summary}</p><small>{verdict.mode}</small>
      <h2>议题与立场</h2>{game.discussion?.summary&&<p>已确认的个人情况 · {game.discussion.summary}</p>}<p>开庭　{game.case.question}（{game.firstSide}）</p><p>结案　{game.topic}（{game.side}）</p><p>初始看法　{game.initial||'未填写'}</p><p>最终看法　{game.finalView||'未填写'}</p>
      {Object.entries({'双方共识':verdict.commonGround,'仍有分歧':verdict.disagreements,'条件化结论':verdict.conditionalConclusions,'待调查的问题':[...verdict.openQuestions,...game.history.filter(h=>h.decision==='暂时搁置').map(h=>h.proposal.question)]}).map(([k,v])=><section key={k}><h2>{k}</h2>{v.length?v.map((s,i)=><p key={i}>{s}</p>):<p>本场未记录。</p>}</section>)}
      <h2>庭上出示的证物</h2>{game.lines.some(l=>l.cardIds?.length)?game.lines.map((l,i)=>l.cardIds?.length?<div key={i}>
        <small>第 {l.round} 轮 · {l.topic}</small>
        {l.target&&<p>目标论点 · {l.evidence?.target.text??targetText(game,l.target)}</p>}
        <p>举证说明 · {l.evidence?.explanation??l.text}</p>
        {(l.evidence?.cards??game.cards.filter(c=>l.cardIds?.includes(c.id))).map(c=><Evidence key={c.id} c={c} unverified={verdict.unverifiedEvidence?.includes(i)&&(c.source!=='demo'||!!c.receipt||c.id.startsWith('zhihu-'))}/>)}
      </div>:null):<p>本场未举证。</p>}
      <h2>观点变更</h2>{game.claims.some(c=>c.status!=='有效')?game.claims.filter(c=>c.status!=='有效').map(c=><p key={c.id}>{c.owner==='opponent'?'对方':'我方'} · {c.status} · {c.text}{c.reason&&' · '+c.reason}</p>):<p>本场没有观点变更。</p>}
      <h2>逆转突破</h2>{reversals.length?reversals.map((line,i)=><div key={i}><p>{line.action} · {line.reversal!.target.text}</p><p>{line.reversal!.reason}</p><blockquote>{line.reversal!.quote}</blockquote><p>对手让步 · {line.reversal!.concession}</p>{!!line.reversal!.basisCardIds.length&&<p>证物 · {line.reversal!.basisCardIds.map(id=>line.evidence?.cards.find(card=>card.id===id)?.title??id).join('、')}</p>}</div>):<p>本场没有逆转突破。</p>}
      <h2>深化问题</h2>{game.history.length?game.history.map((h,i)=><p key={i}>{reframeLabel(h.decision)} · {h.proposal.question}<br/>{h.proposal.discovery}<br/>原辩题 · {h.from}<br/>讨论依据 · {h.proposal.quote}{h.proposal.cardId&&' · '+(game.cards.find(card=>card.id===h.proposal.cardId)?.title??h.proposal.cardId)}</p>):<p>本场没有已处理的深化建议。</p>}
      <h2>探索印记</h2>{game.events.map(e=><p key={e.name}>{e.name} · 第 {e.round} 轮　{e.reason}</p>)}{!game.events.length&&<p>本场未解锁印记。</p>}<button className="primary" onClick={leaveCourt}>返回案件大厅</button></section>:
    game.opening?<section className="panel stack"><h1>{game.topic}</h1><p>新辩题待开场 · {game.side}</p><button disabled={busy} onClick={()=>openNewTopic(game)}>{busy?'正在准备开场…':'继续新题开场'}</button>{err&&<p role="alert">{err}</p>}</section>:
    <><section className="court-heading"><small>交叉质询　 /　 第 {game.round} 轮</small><h1>{game.topic}</h1><p>当前争议 · {game.issue}</p></section>
      <div className="layout"><section className="scene-col"><div className="scene-wrap"><Scene emotion={game.emotion}/></div>
      <Speech key={rival} value={rival} timing={replyTiming.current?.line===spokenLine?replyTiming.current:undefined}/>{game.question&&<p>待答问题 · {game.question}</p>}{ruling&&<p className="panel" role="status">{ruling.assessment&&!ruling.text.startsWith(ruling.assessment.support)?ruling.assessment.support+' · ':''}{ruling.text}</p>}
      {game.pending&&<button disabled={busy} onClick={()=>{setNextSide(game.side);setPanel('深化问题')}}>查看新的辩题建议</button>}
      <div className="panel stack"><div className="actions">{['回应','追问','异议'].map(a=><button disabled={busy} aria-pressed={action===a} key={a} onClick={()=>changeAction(a)}>{a==='异议'?'异议！':a}</button>)}<button onClick={pause}>暂停调查</button></div>
      {showTarget&&<label>目标论点<select disabled={busy} value={selectedTarget} onChange={e=>setDraft({...draft,target:e.target.value})}>{!validTarget&&<option value={selectedTarget} disabled>{selectedTarget?'原目标 · '+targetText(game,selectedTarget):'请选择目标'}</option>}{targets.map(t=><option key={t.id} value={t.id}>{t.owner==='user'?'我方':'对方'} · {t.text}</option>)}</select></label>}
      {!edit&&<label>补充证据（可选）<select disabled={busy} value={ids[0]??''} onChange={e=>setDraft({...draft,cardIds:e.target.value?[e.target.value]:[]})}><option value="">不附证</option>{game.cards.map(c=><option key={c.id} value={c.id}>{c.title}（{c.source==='demo'?'演示':'知乎'}）</option>)}</select></label>}
      {!edit&&<button onClick={pause}>去查证</button>}
      {edit&&<label>变更哪条观点<select value={selectedTarget} onChange={e=>setDraft({...draft,target:e.target.value})}>{current.map(c=><option key={c.id} value={c.id}>{c.text}</option>)}</select></label>}
      {action==='修正'&&<label>修正后的观点<input value={replacement} onChange={e=>setDraft({...draft,replacement:e.target.value})}/></label>}
      <label>{edit?action+'理由（可选）':ids.length?'发言及证物与论点的关系':action==='异议'?'指出对方推理的问题':action==='追问'?'你想厘清什么？':'陈述你的观点'}<textarea rows={3} value={text} maxLength={6000} onChange={e=>setDraft({...draft,text:e.target.value})} placeholder="写下你的想法……" disabled={busy}/></label>
      <div className="form-row"><button className="primary" disabled={busy||disabled} onClick={send}>{busy?'记录官正在审阅…':'提交'+action}</button>{game.topic===game.case.question&&game.case.issues[game.issueIndex+1]&&<button disabled={busy} onClick={()=>{save(advance(game));resetInput()}}>进入下一争议</button>}</div>{err&&<p role="alert">{err}</p>}</div></section>
      <aside className="panel stack"><small>法庭侧记</small><h2>我的论点</h2><span className="tag">{game.side}</span>{current.length?current.map(c=><p key={c.id}>{c.text}</p>):<p>提交一次普通回应，即可留下自己的论点。</p>}<div className="actions">{edits.map(a=><button disabled={!current.length||busy} key={a} onClick={()=>changeAction(a)}>{a}</button>)}</div>
      <h2>证物档案</h2><button onClick={openRoom}>查看已收录证物 · {game.cards.length}</button><h2>庭审笔录</h2>{[...game.lines].reverse().slice(1,4).map((l,i)=><p key={i}><small>{labels[l.speaker]} · 第 {l.round} 轮</small><br/>{l.text}</p>)}<button onClick={()=>setPanel('档案')}>翻阅完整笔录</button></aside></div></>}
    {(panel||game.phase==='closing')&&<div className="overlay"><section className="modal stack" role="dialog" aria-modal="true" aria-label={panel|| (game.phase==='closing'?(conceding?'认输':'结案'):'庭审')}>
      {panel==='逆转突破'&&reversals.length?<><h2>逆转突破</h2><p>被击破的论点 · {reversals.at(-1)!.reversal!.target.text}</p><p>{reversals.at(-1)!.reversal!.reason}</p><p>对手让步 · {reversals.at(-1)!.reversal!.concession}</p><button onClick={()=>{setNextSide(game.side);setPanel(game.pending?'深化问题':'')}}>继续庭审</button></>:
      panel==='深化问题'&&game.pending?<><small>认知事件</small><h2>深化问题</h2><p>原辩题 · {game.topic}</p><blockquote>{game.pending.quote}</blockquote>{game.pending.cardId&&<p>证物 · {game.cards.find(card=>card.id===game.pending?.cardId)?.title}</p>}<p>{game.pending.discovery}</p><h3>{game.pending.question}</h3><label>新题立场<select value={nextSide} onChange={e=>setNextSide(e.target.value==='反方'?'反方':'正方')}><option>正方</option><option>反方</option></select></label>{['接受深化问题','保留原辩题','暂时搁置'].map(d=><button key={d} onClick={()=>{const next=decide(game,game.pending!,d,nextSide);save(next);setPanel('');if(next.opening){resetInput();void openNewTopic(next)}}}>{d}</button>)}</>:
      panel==='结案'||panel==='认输'||game.phase==='closing'?<><h2>{conceding?'确认认输并结案':'为这场庭审落款'}</h2><label>你现在怎么看？（可跳过）<textarea value={final} maxLength={6000} disabled={busy} onChange={e=>reflect(e.target.value)}/></label><button className="primary" disabled={busy} onClick={finish}>{busy?'正在整理笔录…':conceding&&game.phase==='court'?'认输并生成认知判决书':'生成认知判决书'}</button>{err&&<p role="alert">{err}</p>}</>:
      <><h2>探索档案</h2>{badges.map(b=><div key={b}><strong>{b}</strong>　{game.events.find(e=>e.name===b)?.reason||'尚未解锁'}</div>)}<h3>辩题记录</h3>{game.history.map((h,i)=><p key={i}>{reframeLabel(h.decision)} · {h.proposal.question}</p>)}<h3>观点历史</h3>{game.claims.map(c=><p key={c.id}>{c.owner==='opponent'?'对方':'我方'} · {c.status} · {c.text} · {c.topic}{c.issue&&' · '+c.issue}{c.previousId&&' · 前版：'+targetText(game,c.previousId)}{c.reason&&" · "+c.reason}</p>)}<h3>庭审笔录</h3>{game.lines.map((l,i)=><div key={i}><small>第 {l.round} 轮 · {labels[l.speaker]} · {l.topic}</small><p>{l.text}</p>{l.target&&<p>目标论点 · {targetText(game,l.target)}</p>}{!!l.cardIds?.length&&<p>已出示 · {(l.evidence?.cards.map(c=>c.title)??l.cardIds.map(id=>game.cards.find(c=>c.id===id)?.title??id)).join('、')}</p>}</div>)}</>}
      {panel&&game.phase!=='closing'&&<button disabled={busy} onClick={()=>{setPanel('');error('')}}>{game.phase==='investigation'?'返回调查':'返回庭审'}</button>}{game.phase==='closing'&&<button onClick={leaveCourt}>返回案件大厅</button>}</section></div>}
    {flash&&<div className="stamp" role="status">{flash}</div>}
  </main>
}
