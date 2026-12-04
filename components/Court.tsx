'use client'
import {useEffect,useReducer,useRef,useState} from 'react'
import type {Card,Game,Reply,Verdict} from '../types'
import {begin,applyMove,decide,edits} from '../lib/game'
import {question} from '../lib/case'
import Opening from './Opening'
import Scene from './Scene'
import Investigation from './Investigation'

const key='zhiyou-court-v1'
const badges=['发现者','求证者','自省者','开放思考者']
const labels:Record<string,string>={user:'我方',opponent:'闻砚',judge:'庭审记录官'}
async function post<T>(path:string,body:unknown):Promise<T>{
  const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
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
  const [g,save]=useReducer((_:Game|null,v:Game|null)=>v,null)
  const [home,setHome]=useState(true),[panel,setPanel]=useState(''),[action,act]=useState('回应'),[text,write]=useState(''),[target,aim]=useState(''),[replacement,replace]=useState(''),[ids,select]=useState<string[]>([])
  const [busy,wait]=useState(false),lock=useRef(false),[err,error]=useState(''),[flash,signal]=useState(''),[newSide,choose]=useState('按职业任务区分能力'),[final,reflect]=useState('')
  useEffect(()=>{try{const s=localStorage.getItem(key);if(s){const state=JSON.parse(s);if(state.firstSide&&Array.isArray(state.lines))save(state)}}catch{}},[])
  useEffect(()=>{if(g)try{localStorage.setItem(key,JSON.stringify(g))}catch{error('本机存储不可用，本次可继续游玩。')}},[g])
  useEffect(()=>{if(flash){const id=setTimeout(()=>signal(''),2600);return ()=>clearTimeout(id)}},[flash])
  function resetInput(){write('');replace('');aim('');select([]);act('回应');error('')}
  if(home||!g)return <Opening resume={g?()=>setHome(false):undefined} onStart={(side,initial)=>{resetInput();setPanel('');reflect('');save(begin(side,initial));setHome(false)}}/>
  const game=g
  const rival=[...game.lines].reverse().find(l=>l.speaker==='opponent')?.text||''
  const current=game.claims.filter(c=>c.topic===game.topic&&c.status==='有效')
  const edit=edits.includes(action)
  const disabled=!text.trim()||(action==='举证'&&!ids.length)||(edit&&!target)||(action==='修正'&&!replacement.trim())
  async function send(){
    if(lock.current||disabled)return
    lock.current=true;wait(true);error('')
    const move={action,text:text.trim(),replacement:action==='修正'?replacement.trim():'',target:edit?target:'',cardIds:action==='举证'?ids:[]}
    try{const reply=await post<Reply>('debate',{game,...move})
      const next=applyMove(game,move,reply);save(next);resetInput()
      const award=next.events.slice(game.events.length).map(e=>e.name).join(' · ')
      signal([reply.sustained&&action==='异议'?'异议成立':'',award&&'探索印记 · '+award].filter(Boolean).join('  /  '))
    }catch(e){error((e as Error).message)}finally{lock.current=false;wait(false)}
  }
  async function finish(){
    if(lock.current)return
    lock.current=true;wait(true);error('')
    try{const verdict=await post<Verdict>('verdict',{game,finalView:final.trim()});save({...game,verdict,phase:'verdict',finalView:final.trim()});setPanel('')}
    catch(e){error((e as Error).message)}finally{lock.current=false;wait(false)}
  }
  function changeAction(a:string){act(a);aim(current.at(-1)?.id||'');error('')}
  const verdict=game.verdict
  return <main className="game-shell">
    <header className="topbar"><strong className="brand">知有异议</strong><span className="tag">最粗糙的 Demo · {mode} · 证据演示</span><nav className="toolbar"><button disabled={busy} onClick={()=>setHome(true)}>案件大厅</button>{game.phase==='court'&&<><button disabled={busy} onClick={()=>setPanel('档案')}>探索档案</button><button disabled={busy} onClick={()=>{error('');setPanel('结案')}}>结束探索</button></>}</nav></header>
    {game.phase==='investigation'?<Investigation game={game} onBack={()=>save({...game,phase:'court'})} onCollect={c=>{if(!game.cards.some(e=>e.id===c.id))save({...game,cards:[...game.cards,c]})}}/>:
    game.phase==='verdict'&&verdict?<section className="report"><small>知有异议　·　结案文书</small><h1>认知判决书</h1><p>{verdict.summary}</p><small>{verdict.mode}</small>
      <h2>议题与立场</h2><p>开庭　{question}（{game.firstSide}）</p><p>结案　{game.topic}（{game.side}）</p><p>初始看法　{game.initial||'未填写'}</p><p>最终看法　{game.finalView||'未填写'}</p>
      {Object.entries({'双方共识':verdict.commonGround,'仍有分歧':verdict.disagreements,'条件化结论':verdict.conditionalConclusions,'待调查的问题':[...verdict.openQuestions,...game.history.filter(h=>h.decision==='暂时搁置').map(h=>h.proposal.question)]}).map(([k,v])=><section key={k}><h2>{k}</h2>{v.length?v.map((s,i)=><p key={i}>{s}</p>):<p>本场未记录。</p>}</section>)}
      <h2>庭上出示的证物</h2>{game.lines.some(l=>l.cardIds?.length)?game.cards.filter(c=>game.lines.some(l=>l.cardIds?.includes(c.id))).map(c=><Evidence key={c.id} c={c}/>):<p>本场未举证。</p>}
      <h2>观点变更</h2>{game.claims.some(c=>c.reason)?game.lines.filter(l=>l.speaker==='user'&&l.text.startsWith('对「')).map((l,i)=><p key={i}>{l.text}</p>):<p>本场没有观点变更。</p>}
      <h2>逆转记录</h2>{game.history.length?game.history.map((h,i)=><p key={i}>{h.decision} · {h.proposal.question}<br/>{h.proposal.discovery}</p>):<p>沿原辩题完成探索。</p>}
      <h2>探索印记</h2>{game.events.map(e=><p key={e.name}>{e.name} · 第 {e.round} 轮　{e.reason}</p>)}{!game.events.length&&<p>本场未解锁印记。</p>}<button className="primary" onClick={()=>setHome(true)}>返回案件大厅</button></section>:
    <><section className="court-heading"><small>交叉质询　 /　 第 {game.round} 轮</small><h1>{game.topic}</h1></section>
      <div className="layout"><section className="scene-col"><div className="scene-wrap"><Scene emotion={game.emotion}/></div>
      <Speech key={game.lines.length} value={rival}/>
      <div className="panel stack"><div className="actions">{['追问','异议','举证','调查'].map(a=><button disabled={busy} aria-pressed={action===a} key={a} onClick={()=>a==='调查'?save({...game,phase:'investigation'}):changeAction(a)}>{a==='异议'?'异议！':a}</button>)}</div>
      {action==='举证'&&<fieldset><legend>选择要出示的证物</legend>{game.cards.length?game.cards.map(c=><label key={c.id}><input type="checkbox" checked={ids.includes(c.id)} onChange={e=>select(e.target.checked?[...ids,c.id]:ids.filter(x=>x!==c.id))}/>{c.title}（{c.source==='demo'?'演示':'知乎'}）</label>):<p>先去调查地点收录一张证物。</p>}</fieldset>}
      {edit&&<label>变更哪条观点<select value={target} onChange={e=>aim(e.target.value)}>{current.map(c=><option key={c.id} value={c.id}>{c.text}</option>)}</select></label>}
      {action==='修正'&&<label>修正后的观点<input value={replacement} onChange={e=>replace(e.target.value)}/></label>}
      <label>{edit?action+'理由':action==='举证'?'证物如何支持或限制当前论点？':action==='异议'?'指出对方推理的问题':action==='追问'?'你想厘清什么？':'陈述你的观点'}<textarea rows={3} value={text} onChange={e=>write(e.target.value)} placeholder="写下你的想法……" disabled={busy}/></label>
      <div className="form-row"><button disabled={busy||action==='回应'} onClick={()=>changeAction('回应')}>普通回应</button><button className="primary" disabled={busy||disabled} onClick={send}>{busy?'记录官正在审阅…':'提交'+action}</button></div>{err&&<p role="alert">{err}</p>}</div></section>
      <aside className="panel stack"><small>法庭侧记</small><h2>我的论点</h2><span className="tag">{game.side}</span>{current.length?current.map(c=><p key={c.id}>{c.text}</p>):<p>提交一次普通回应，即可留下自己的论点。</p>}<div className="actions">{edits.map(a=><button disabled={!current.length||busy} key={a} onClick={()=>changeAction(a)}>{a}</button>)}</div>
      <h2>证物档案</h2><button disabled={busy} onClick={()=>setPanel('证物')}>查看已收录证物 · {game.cards.length}</button><h2>庭审笔录</h2>{[...game.lines].reverse().slice(1,4).map((l,i)=><p key={i}><small>{labels[l.speaker]} · 第 {l.round} 轮</small><br/>{l.text}</p>)}<button onClick={()=>setPanel('档案')}>翻阅完整笔录</button></aside></div></>}
    {(panel||game.pending)&&<div className="overlay"><section className="modal stack" role="dialog" aria-modal="true" aria-label={game.pending?'认知逆转':panel}>
      {game.pending?<><small>认知事件</small><h2>认知逆转</h2><p>原辩题 · {game.topic}</p><blockquote>{game.pending.quote}</blockquote><p>{game.pending.discovery}</p><h3>{game.pending.question}</h3><label>新的探索立场<select value={newSide} onChange={e=>choose(e.target.value)}>{['按职业任务区分能力','探索共同基础','暂不预设结论'].map(s=><option key={s}>{s}</option>)}</select></label>{['接受逆转','保留原辩题','暂时搁置'].map(d=><button key={d} onClick={()=>{save(decide(game,game.pending!,d,newSide));setPanel('')}}>{d}</button>)}</>:
      panel==='结案'?<><h2>为这场庭审落款</h2><label>你现在怎么看？（可跳过）<textarea value={final} onChange={e=>reflect(e.target.value)}/></label><button className="primary" disabled={busy} onClick={finish}>{busy?'正在整理笔录…':'生成认知判决书'}</button>{err&&<p role="alert">{err}</p>}</>:
      panel==='证物'?<><h2>证物档案</h2>{game.cards.length?game.cards.map(c=><Evidence key={c.id} c={c}/>):<p>还没有收录证物。进入调查地图寻找线索。</p>}</>:
      <><h2>探索档案</h2>{badges.map(b=><div key={b}><strong>{b}</strong>　{game.events.find(e=>e.name===b)?.reason||'尚未解锁'}</div>)}<h3>辩题记录</h3>{game.history.map((h,i)=><p key={i}>{h.decision} · {h.proposal.question}</p>)}<h3>庭审笔录</h3>{game.lines.map((l,i)=><div key={i}><small>第 {l.round} 轮 · {labels[l.speaker]} · {l.topic}</small><p>{l.text}</p></div>)}</>}
      {!game.pending&&<button disabled={busy} onClick={()=>{setPanel('');error('')}}>返回庭审</button>}</section></div>}
    {flash&&<div className="stamp" role="status">{flash}</div>}
  </main>
}
