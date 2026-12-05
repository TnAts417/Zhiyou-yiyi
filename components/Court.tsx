'use client'
import {useEffect,useRef,useState} from 'react'
import type {Card,Game,Reply,Verdict} from '../types'
import {begin,advance,applyMove,closeCase,decide,editClaim,edits,emptyMove,activeTargets,opponentTargets,targetText,type Move} from '../lib/game'
import {z} from 'zod'
import {gameInput} from '../lib/game-input'
import Opening from './Opening'
import Scene from './Scene'
import Investigation from './Investigation'

const key='zhiyou-court-v2'
const localSave=z.object({game:gameInput,draft:z.object({
  action:z.string(),text:z.string(),target:z.string(),replacement:z.string(),cardIds:z.array(z.string()),
}),final:z.string()})
const badges=['发现者','求证者','自省者','开放思考者']
const labels:Record<string,string>={user:'我方',opponent:'闻砚',judge:'庭审记录官'}
async function post<T>(path:string,body:unknown,signal:AbortSignal):Promise<T>{
  const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.any([signal,AbortSignal.timeout(45000)])})
  const data=await res.json().catch(()=>({}))
  if(!res.ok)throw new Error(data.error||'请求失败，请重试。')
  return data
}
function Speech({value}:{value:string}){
  const [n,set]=useState(0)
  useEffect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches){set(value.length);return}
    const id=setInterval(()=>set(k=>{if(k+3>=value.length)clearInterval(id);return k+3}),28)
    return ()=>clearInterval(id)},[value])
  return <div className="dialogue"><small>对席律师 · 闻砚</small><p aria-label={value}>{value.slice(0,n)}</p>{n<value.length&&<button onClick={()=>set(value.length)}>显示全文</button>}</div>
}
function Evidence({c}:{c:Card}){
  return <article className="panel"><small>{c.type} · {c.source==='demo'?'演示材料':'知乎摘要'}</small><h3>{c.title}</h3><p>{c.summary}</p><small>{c.relevance}</small>{c.url&&<p><a href={c.url} target="_blank" rel="noreferrer">阅读原文 · {c.author||'知乎'}</a></p>}</article>
}
export default function Court({mode}:{mode:string}){
  const [g,save]=useState<Game|null>(null)
  const [home,setHome]=useState(true),[panel,setPanel]=useState('')
  const [draft,setDraft]=useState<Move>(emptyMove)
  const {action,text,target,replacement,cardIds:ids}=draft
  const [busy,wait]=useState(false),[err,error]=useState(''),[flash,signal]=useState('')
  const [final,reflect]=useState(''),[notice,setNotice]=useState('')
  const request=useRef<AbortController|null>(null)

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
      const move=parsed.data.draft
      const legacy=/^opponent-(\d+)$/.exec(move.target)
      const opening=legacy && parsed.data.game.claims.find(c=>c.id==='opening-'+legacy[1])
      setDraft(opening?{...move,target:opening.id}:move)
      reflect(parsed.data.final)
    } catch {setNotice('无法读取本机存档，可以开始新案。')}
  },[])
  useEffect(()=>{
    if(g)try{localStorage.setItem(key,JSON.stringify({game:g,draft,final}))}
    catch{setNotice('本机无法保存，刷新后可能丢失进度。')}
  },[g,draft,final])
  useEffect(()=>()=>request.current?.abort(),[])
  useEffect(()=>{if(flash){const id=setTimeout(()=>signal(''),2600);return ()=>clearTimeout(id)}},[flash])

  function cancel(){
    const active=request.current
    request.current=null
    active?.abort()
    wait(false)
    error('')
  }
  function resetInput(){setDraft(emptyMove);error('')}
  if(home||!g)return <Opening notice={notice} resume={g?()=>setHome(false):undefined} onStart={(side,initial)=>{
    cancel();resetInput();setPanel('');signal('');reflect('');save(begin(side,initial));setHome(false)
  }}/>

  const game=g
  const opponents=opponentTargets(game)
  const targets=action==='举证'?activeTargets(game):opponents
  const rival=game.lines.findLast(l=>l.round===game.round&&l.topic===game.topic&&l.speaker==='opponent')?.text||''
  const ruling=game.lines.findLast(l=>l.round===game.round&&l.speaker==='judge')
  const current=game.claims.filter(c=>c.owner==='user'&&c.topic===game.topic&&c.status==='有效')
  const edit=edits.includes(action)
  const selectable=edit?current:targets
  const selectedTarget=target||(edit?current.at(-1)?.id:targets[0]?.id)||''
  const validTarget=selectable.some(c=>c.id===selectedTarget)
  const disabled=edit
    ? !validTarget||(action==='修正'&&!replacement.trim())
    : !text.trim()||(action!=='回应'&&!validTarget)||(action==='举证'&&!ids.length)

  async function send(){
    if(request.current||disabled||game.phase!=='court')return
    const move={...draft,text:text.trim(),replacement:replacement.trim(),target:action==='回应'?'':selectedTarget,cardIds:action==='举证'?ids:[]}
    if(edit){save(editClaim(game,move));resetInput();return}
    const active=new AbortController()
    request.current=active
    wait(true);error('')
    try {
      const reply=await post<Reply>('debate',{game,...move},active.signal)
      if(request.current!==active)return
      const next=applyMove(game,move,reply)
      save(next)
      resetInput()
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
    setDraft({...draft,target:action==='回应'?targets[0]?.id||'':selectedTarget})
    save({...game,phase:'investigation'})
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
    const nextTargets=next==='举证'?activeTargets(game):opponents
    setDraft({...draft,action:next,target:edits.includes(next)?current.at(-1)?.id||'':nextTargets[0]?.id||''})
    error('')
  }
  function leaveCourt(){cancel();setPanel('');setHome(true)}
  function startClosing(next:'结案'|'认输'){cancel();setPanel(next)}
  const verdict=game.verdict
  return <main className="game-shell">
    <header className="topbar"><strong className="brand">知有异议</strong><span className="tag">{mode} · 证据演示</span><nav className="toolbar"><button onClick={leaveCourt}>案件大厅</button>{game.phase==='court'&&<><button disabled={busy} onClick={()=>setPanel('档案')}>探索档案</button><button onClick={()=>startClosing('认输')}>我认输</button></>}{(game.phase==="court"||game.phase==="investigation")&&<button onClick={()=>startClosing('结案')}>结束探索</button>}</nav></header>{notice&&<p role="status">{notice}</p>}
    {game.phase==='investigation' ? <Investigation
      game={game}
      target={target?targetText(game,target):opponents[0]?.text||rival}
      question={text||game.question||''}
      onBack={()=>save({...game,phase:'court'})}
      onCollect={card=>save(latest=>latest?.phase==='investigation'&&!latest.cards.some(c=>c.id===card.id)
        ? {...latest,cards:[...latest.cards,card]} : latest)}
    /> :
    game.phase==='closing'?null:
    game.phase==='verdict'&&verdict?<section className="report"><small>知有异议　·　结案文书</small><h1>认知判决书</h1><p>{verdict.summary}</p><small>{verdict.mode}</small>
      <h2>议题与立场</h2><p>开庭　{game.case.question}（{game.firstSide}）</p><p>结案　{game.topic}（{game.side}）</p><p>初始看法　{game.initial||'未填写'}</p><p>最终看法　{game.finalView||'未填写'}</p>
      {Object.entries({'双方共识':verdict.commonGround,'仍有分歧':verdict.disagreements,'条件化结论':verdict.conditionalConclusions,'待调查的问题':[...verdict.openQuestions,...game.history.filter(h=>h.decision==='暂时搁置').map(h=>h.proposal.question)]}).map(([k,v])=><section key={k}><h2>{k}</h2>{v.length?v.map((s,i)=><p key={i}>{s}</p>):<p>本场未记录。</p>}</section>)}
      <h2>庭上出示的证物</h2>{game.lines.some(l=>l.cardIds?.length)?game.lines.filter(l=>l.cardIds?.length).map((l,i)=><div key={i}>{l.target&&<p>目标论点 · {l.evidence?.target.text??targetText(game,l.target)}</p>}<p>举证说明 · {l.evidence?.explanation??l.text}</p>{(l.evidence?.cards??game.cards.filter(c=>l.cardIds?.includes(c.id))).map(c=><Evidence key={c.id} c={c}/>)}</div>):<p>本场未举证。</p>}
      <h2>观点变更</h2>{game.claims.some(c=>c.status!=='有效')?game.claims.filter(c=>c.status!=='有效').map(c=><p key={c.id}>{c.owner==='opponent'?'对方':'我方'} · {c.status} · {c.text}{c.reason&&' · '+c.reason}</p>):<p>本场没有观点变更。</p>}
      <h2>逆转记录</h2>{game.history.length?game.history.map((h,i)=><p key={i}>{h.decision} · {h.proposal.question}<br/>{h.proposal.discovery}</p>):<p>沿原辩题完成探索。</p>}
      <h2>探索印记</h2>{game.events.map(e=><p key={e.name}>{e.name} · 第 {e.round} 轮　{e.reason}</p>)}{!game.events.length&&<p>本场未解锁印记。</p>}<button className="primary" onClick={leaveCourt}>返回案件大厅</button></section>:
    <><section className="court-heading"><small>交叉质询　 /　 第 {game.round} 轮</small><h1>{game.topic}</h1><p>当前争议 · {game.issue}</p></section>
      <div className="layout"><section className="scene-col"><div className="scene-wrap"><Scene emotion={game.emotion}/></div>
      <Speech key={rival} value={rival}/>{game.question&&<p>待答问题 · {game.question}</p>}{ruling&&<p className="panel" role="status">{ruling.assessment&&!ruling.text.startsWith(ruling.assessment.support)?ruling.assessment.support+' · ':''}{ruling.text}</p>}
      {game.pending&&<button disabled={busy} onClick={()=>setPanel("认知逆转")}>查看新的辩题建议</button>}
      <div className="panel stack"><div className="actions">{['追问','异议','举证'].map(a=><button disabled={busy} aria-pressed={action===a} key={a} onClick={()=>changeAction(a)}>{a==='异议'?'异议！':a}</button>)}<button onClick={pause}>暂停调查</button></div>
      {['追问','异议','举证'].includes(action)&&<label>目标论点<select disabled={busy} value={selectedTarget} onChange={e=>setDraft({...draft,target:e.target.value})}>{!validTarget&&<option value={selectedTarget} disabled>{selectedTarget?'原目标 · '+targetText(game,selectedTarget):'请选择目标'}</option>}{targets.map(t=><option key={t.id} value={t.id}>{t.owner==='user'?'我方':'对方'} · {t.text}</option>)}</select></label>}
      {action==='举证'&&<fieldset><legend>选择要出示的证物</legend>{game.cards.length?game.cards.map(c=><label key={c.id}><input type="checkbox" checked={ids.includes(c.id)} disabled={busy} onChange={e=>setDraft({...draft,cardIds:e.target.checked?[...ids,c.id]:ids.filter(x=>x!==c.id)})}/>{c.title}（{c.source==='demo'?'演示':'知乎'}）</label>):<p>先去调查地点收录一张证物。</p>}</fieldset>}
      {edit&&<label>变更哪条观点<select value={selectedTarget} onChange={e=>setDraft({...draft,target:e.target.value})}>{current.map(c=><option key={c.id} value={c.id}>{c.text}</option>)}</select></label>}
      {action==='修正'&&<label>修正后的观点<input value={replacement} onChange={e=>setDraft({...draft,replacement:e.target.value})}/></label>}
      <label>{edit?action+'理由（可选）':action==='举证'?'证物如何支持或限制当前论点？':action==='异议'?'指出对方推理的问题':action==='追问'?'你想厘清什么？':'陈述你的观点'}<textarea rows={3} value={text} maxLength={6000} onChange={e=>setDraft({...draft,text:e.target.value})} placeholder="写下你的想法……" disabled={busy}/></label>
      <div className="form-row"><button disabled={busy||action==='回应'} onClick={()=>changeAction('回应')}>普通回应</button><button className="primary" disabled={busy||disabled} onClick={send}>{busy?'记录官正在审阅…':'提交'+action}</button>{game.topic===game.case.question&&game.case.issues[game.issueIndex+1]&&<button disabled={busy} onClick={()=>{save(advance(game));resetInput()}}>进入下一争议</button>}</div>{err&&<p role="alert">{err}</p>}</div></section>
      <aside className="panel stack"><small>法庭侧记</small><h2>我的论点</h2><span className="tag">{game.side}</span>{current.length?current.map(c=><p key={c.id}>{c.text}</p>):<p>提交一次普通回应，即可留下自己的论点。</p>}<div className="actions">{edits.map(a=><button disabled={!current.length||busy} key={a} onClick={()=>changeAction(a)}>{a}</button>)}</div>
      <h2>证物档案</h2><button disabled={busy} onClick={()=>setPanel('证物')}>查看已收录证物 · {game.cards.length}</button><h2>庭审笔录</h2>{[...game.lines].reverse().slice(1,4).map((l,i)=><p key={i}><small>{labels[l.speaker]} · 第 {l.round} 轮</small><br/>{l.text}</p>)}<button onClick={()=>setPanel('档案')}>翻阅完整笔录</button></aside></div></>}
    {(panel||game.phase==='closing')&&<div className="overlay"><section className="modal stack" role="dialog" aria-modal="true" aria-label={panel|| (game.phase==='closing'?(conceding?'认输':'结案'):'认知逆转')}>
      {panel==='认知逆转'&&game.pending?<><small>认知事件</small><h2>认知逆转</h2><p>原辩题 · {game.topic}</p><blockquote>{game.pending.quote}</blockquote><p>{game.pending.discovery}</p><h3>{game.pending.question}</h3>{['接受逆转','保留原辩题','暂时搁置'].map(d=><button key={d} onClick={()=>{save(decide(game,game.pending!,d));setPanel('')}}>{d}</button>)}</>:
      panel==='结案'||panel==='认输'||game.phase==='closing'?<><h2>{conceding?'确认认输并结案':'为这场庭审落款'}</h2><label>你现在怎么看？（可跳过）<textarea value={final} maxLength={6000} disabled={busy} onChange={e=>reflect(e.target.value)}/></label><button className="primary" disabled={busy} onClick={finish}>{busy?'正在整理笔录…':conceding&&game.phase==='court'?'认输并生成认知判决书':'生成认知判决书'}</button>{err&&<p role="alert">{err}</p>}</>:
      panel==='证物'?<><h2>证物档案</h2>{game.cards.length?game.cards.map(c=><Evidence key={c.id} c={c}/>):<p>还没有收录证物。进入调查地图寻找线索。</p>}</>:
      <><h2>探索档案</h2>{badges.map(b=><div key={b}><strong>{b}</strong>　{game.events.find(e=>e.name===b)?.reason||'尚未解锁'}</div>)}<h3>辩题记录</h3>{game.history.map((h,i)=><p key={i}>{h.decision} · {h.proposal.question}</p>)}<h3>观点历史</h3>{game.claims.map(c=><p key={c.id}>{c.owner==='opponent'?'对方':'我方'} · {c.status} · {c.text} · {c.topic}{c.issue&&' · '+c.issue}{c.previousId&&' · 前版：'+targetText(game,c.previousId)}{c.reason&&" · "+c.reason}</p>)}<h3>庭审笔录</h3>{game.lines.map((l,i)=><div key={i}><small>第 {l.round} 轮 · {labels[l.speaker]} · {l.topic}</small><p>{l.text}</p>{l.target&&<p>目标论点 · {targetText(game,l.target)}</p>}{!!l.cardIds?.length&&<p>已出示 · {(l.evidence?.cards.map(c=>c.title)??l.cardIds.map(id=>game.cards.find(c=>c.id===id)?.title??id)).join('、')}</p>}</div>)}</>}
      {panel&&game.phase!=='closing'&&<button disabled={busy} onClick={()=>{setPanel('');error('')}}>{game.phase==='investigation'?'返回调查':'返回庭审'}</button>}{game.phase==='closing'&&<button onClick={leaveCourt}>返回案件大厅</button>}</section></div>}
    {flash&&<div className="stamp" role="status">{flash}</div>}
  </main>
}
