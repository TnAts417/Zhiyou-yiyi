import {useEffect,useRef,useState} from 'react'
import type {Card,SourceCard} from '../../types'
import {opponentTargets} from '../../lib/game'
import {sourceCardSchema} from '../../lib/game-input'
import {recordSearch,searchStamp} from '../../lib/search-history'

import {investigationReplySchema,investigationResultSchema} from '../../lib/investigation-input'
import {AssetSlot,GameDialog,PreviewTag,Scene,type ViewProps} from './components'
import {getSearchGuide,places} from './fixtures'
import {useLive} from './live-context'
import InvestigationResults from './InvestigationResults'
import WitnessInterview from './WitnessInterview'
import {emptyPlaceWorkspace,findInvestigationDraft,saveInvestigationDraft,type InquiryResult,type PlaceWorkspace,type SearchScope} from './investigation-workspace'
import styles from './ui-skeleton.module.css'
import wallStyles from './investigation-evidence-wall.module.css'

const goals={archive:'要搜索的材料或主题',witness:'想了解哪类人的经历？',counterexample:'要检验的论点原句',forum:'想比较哪个具体问题？'}

async function request(body:unknown,signal:AbortSignal,operation?:string,attempt=1){
  const response=await fetch('/api/investigate',{method:'POST',headers:{'Content-Type':'application/json',...(operation&&{'x-zhiyou-operation':operation,'x-zhiyou-attempt':String(attempt)})},signal,body:JSON.stringify(body)})
  const data=await response.json()
  if(!response.ok)throw new Error(data.error||'服务暂不可用，请重试。')
  return data
}

export default function InvestigationView({state,dispatch}:ViewProps){
  const {game,draft,prepared,setHistory,collectCard,preCards,investigationWorkspace,setInvestigationWorkspace,requestSignal,requestIsCurrent,conflict}=useLive()
  const {place,dialog}=state.research
  const currentPlace=places.find(item=>item.id===place)!
  const selected=game?.claims.find(claim=>claim.id===draft.target&&claim.topic===game.topic&&claim.status==='有效')
  const guide=getSearchGuide(state,{target:selected?.text,directions:prepared?.discussion.directions})
  const {topic}=guide
  const draftScope={topic,issue:game?.issue}
  const area=investigationWorkspace[place]??emptyPlaceWorkspace
  const edits=findInvestigationDraft(area,draftScope)
  const keywords=edits?.keywords??(place==='archive'?guide.keywords[0]:'')
  const opponents=game?opponentTargets(game):[]
  const picked=opponents.find(claim=>claim.id===(edits?.selectedClaim??draft.target))
  const goal=(edits?.goal??(place==='counterexample'?picked?.text??'':guide.goal)).trim()
  const result=area.result
  const candidate=place==='witness'?result?.candidates?.find(card=>card.id===area.selectedSource):undefined
  const witness=candidate&&(area.witnessSources?.[candidate.id]??candidate)
  const [busy,setBusy]=useState('')
  const pending=useRef<AbortController|null>(null)
  const searchRetry=useRef<{key:string;stamp:ReturnType<typeof searchStamp>;attempt:number}|null>(null)
  const analysisAttempts=useRef<{id:string;attempt:number}|null>(null)
  useEffect(()=>()=>{pending.current?.abort();pending.current=null},[])
  const scope:SearchScope={
    topic,goal,keywords:keywords.trim(),issue:draftScope.issue,argument:picked?.text||selected?.text||guide.focus,
    context:[state.pendingQuestion,(game?.discussion??prepared?.discussion)?.summary,...(game?.lines??[]).filter(line=>line.topic===topic).slice(-3).map(line=>line.text)].filter(Boolean).join(' ').slice(0,6000),
    positions:state.activeCase.positions.map(p=>p.label+' · '+p.summary),
    target:place==='counterexample'&&goal?{id:picked?.text===goal?picked.id:'manual:'+goal,text:goal}:undefined
  }
  const show=(next:'query'|'results'|'interview'|null)=>dispatch({type:'research',patch:{dialog:next}})
  const pause=()=>{close();dispatch({type:'navigate',screen:'hub'})}
  const patch=(change:Partial<PlaceWorkspace>)=>setInvestigationWorkspace(prev=>({...prev,[place]:{...area,...prev[place],...change}}))
  function editQuery(change:Parameters<typeof saveInvestigationDraft>[2]){
    setInvestigationWorkspace(prev=>({...prev,[place]:saveInvestigationDraft(prev[place]??area,draftScope,change)}))
  }

  function close(next:'results'|null=null){
    pending.current?.abort();pending.current=null;setBusy('');show(next)
  }
  async function run(label:string,work:(signal:AbortSignal)=>Promise<void>){
    if(pending.current||state.closed||conflict||!requestIsCurrent())return
    const controller=new AbortController();pending.current=controller;setBusy(label);patch({error:''})
    const scope=requestSignal()
    try{
      await work(AbortSignal.any([controller.signal,scope,AbortSignal.timeout(45000)]))
    }catch(error){
      if(!controller.signal.aborted&&!scope.aborted)patch({error:error instanceof Error?error.message:'调查未完成，请重试。'})
    }finally{
      if(pending.current===controller){pending.current=null;setBusy('')}
    }
  }
  function record(search:SearchScope,stamp:ReturnType<typeof searchStamp>,result?:InquiryResult,error?:string){
    const finished=result?.cards??[]
    const leads=result?.sources.filter(raw=>!finished.some(card=>card.id===raw.id)).map(card=>({...card,lead:true}))??[]
    setHistory(previous=>recordSearch(previous,{origin:'investigation',topic:search.topic,issue:search.issue,goal:search.goal,place,
      query:result?.query??search.keywords},[...finished,...leads],stamp,error))
  }
  async function analyze(search:SearchScope,previous:InquiryResult,stamp:ReturnType<typeof searchStamp>,signal:AbortSignal){
    setBusy('正在整理')
    const last=analysisAttempts.current
    const attempt=last?.id===stamp.id?last.attempt+1:1
    analysisAttempts.current={id:stamp.id,attempt}
    const next=investigationResultSchema.parse(await request({...search,place,operation:'analyze',sources:previous.sources,
      breakdown:previous.breakdown,query:previous.query},signal,stamp.id,attempt))
    signal.throwIfAborted()
    patch({result:next});record(search,stamp,next)
  }
  function search(){
    void run('正在检索',async signal=>{
      const key=JSON.stringify([place,scope])
      const last=searchRetry.current
      const trace=last?.key===key?{...last,attempt:last.attempt+1}:{key,stamp:searchStamp(),attempt:1}
      searchRetry.current=trace
      const {stamp}=trace
      let found:InquiryResult
      try{
        found=investigationResultSchema.parse(await request({...scope,place,operation:'search',searchOnly:true},signal,stamp.id,trace.attempt))
      }catch(error){
        if(!signal.aborted||signal.reason?.name==='TimeoutError')record(scope,stamp,undefined,error instanceof Error?error.message:'调查失败')
        throw error
      }
      signal.throwIfAborted()
      searchRetry.current=null
      patch({result:found,scope,stamp,selectedCard:'',selectedSource:'',turns:{},question:'',witnessDrafts:{},witnessSources:{}});record(scope,stamp,found);show('results')
      if(found.status==='unprocessed')await analyze(scope,found,stamp,signal)
    })
  }
  function retry(){
    if(result&&area.scope&&area.stamp)void run('正在整理',signal=>analyze(area.scope!,result,area.stamp!,signal))
  }
  function suggest(){
    void run('正在拟关键词',async signal=>{
      const data=await request({...scope,place,operation:'suggest'},signal)
      signal.throwIfAborted();editQuery({keywords:data.query})
    })
  }
  async function prepareWitness(source:SourceCard,signal:AbortSignal){
    const cached=area.witnessSources?.[source.id]
    if(cached)return cached
    if(area.turns[source.id]?.length)return source
    const data=await request({...area.scope,place,operation:'openWitness',sources:[source]},signal)
    const read=sourceCardSchema.parse(data.source)
    signal.throwIfAborted()
    patch({witnessSources:{...area.witnessSources,[source.id]:read}})
    return read
  }
  function openInterview(id:string){
    patch({selectedSource:id,error:''})
    show('interview')
    const source=result?.candidates?.find(card=>card.id===id)
    if(source&&!area.witnessSources?.[source.id]&&!area.turns[source.id]?.length)
      void run('正在阅读案例',async signal=>{await prepareWitness(source,signal)})
  }
  function ask(sources:SourceCard[],key:string,message=area.question){
    const question=message.trim()
    if(!question||!area.scope)return
    const turns=area.turns[key]??[]
    if(place==='witness'&&!pending.current)patch({witnessDrafts:{...area.witnessDrafts,[key]:question}})
    void run('正在回答',async signal=>{
      const reading=place==='witness'?[await prepareWitness(sources[0],signal)]:sources
      const reply=investigationReplySchema.parse(await request({...area.scope,place,operation:'reply',sources:reading,question,turns:turns.slice(-8)},signal))
      signal.throwIfAborted();patch({...(place==='witness'?{witnessDrafts:{...area.witnessDrafts,[key]:''}}:{question:''}),turns:{...area.turns,[key]:[...turns,{...reply,question}]}})
    })
  }
  function matchingTestimony(cards:Card[],source:SourceCard,quote:string){
    return cards.find(card=>card.investigation?.kind==='testimony'&&card.investigation.sources.some(ref=>
      ref.card.id===source.id&&ref.card.receipt===source.receipt&&ref.quote===quote))
  }
  function testimony(source:SourceCard,quote=source.excerpt){
    if(!quote||!area.scope||!area.stamp||!result)return
    if(matchingTestimony(game?.cards??preCards,source,quote))return
    const previous=matchingTestimony(result.cards,source,quote)
    if(previous){collectCard(previous);return}
    void run('正在生成证言卡',async signal=>{
      const {card}=await request({...area.scope,place,operation:'testimony',sources:[source],quote},signal) as {card:Card}
      signal.throwIfAborted()
      const next={...result,cards:[...result.cards,card]}
      patch({result:next,selectedCard:card.id});record(area.scope!,area.stamp!,next);collectCard(card)
    })
  }
  const legacyRecord=state.searchHistory.find(record=>record.id===state.research.currentRecordId&&record.place===place)
  const legacyIds=result?[]:legacyRecord?.evidenceIds??[]
  const resultActions=<>
    {!state.closed&&!!result?.sources.length&&['analysis_error','unprocessed'].includes(result.status)&&<button disabled={!!busy} onClick={retry}>重新整理</button>}
    {!state.closed&&<button disabled={!!busy} onClick={()=>show('query')}>调整调查 →</button>}
    <button onClick={pause}>返回大厅 →</button>
  </>
  return <section className={styles.investigationScreen} aria-label="调查取证">
    <Scene key={place} name={place}/>
    <div className={styles.investigationPanel}>
      <header className={styles.investigationHead}>
        <div><span className={styles.locationBadge}>调查取证 · {state.closed ? '只读档案' : state.courtHasOpened ? '庭审已暂停' : '尚未开庭'}</span><h1>{currentPlace.title}</h1><p>{currentPlace.description}</p></div>
        <button className={styles.secondary} onClick={()=>dispatch({type:'open-room'})}>证物管理室</button><button className={styles.secondary} onClick={pause}>← 返回大厅</button>
      </header>
      <div className={styles.investigationWorktable}>
        <nav className={styles.locationNav} aria-label="调查地点">{places.map(item=><button key={item.id} aria-pressed={place===item.id}
          onClick={()=>dispatch({type:'research',patch:{place:item.id,dialog:null}})}>
          <span><strong>{item.title}</strong><em>{item.kind}</em></span><b aria-hidden="true">→</b>
        </button>)}</nav>
        <article className={styles.investigationBrief}><AssetSlot name="investigationHall" className={styles.briefBackdrop}/><div>
          <PreviewTag>调查</PreviewTag><h2>调查手记</h2><p>{topic}</p>
          <dl><dt>当前争议</dt><dd>{state.courtHasOpened ? scope.argument : '首次开庭后形成争议焦点。'}</dd><dt>待证问题</dt><dd>{goal||guide.goal}</dd><dt>建议地点</dt><dd>{places.find(item=>item.id===guide.place)?.title} · {guide.prompt}</dd></dl>
          <div className={styles.investigationActions}>
            {(result||legacyRecord)&&<button className={styles.secondary} onClick={()=>show('results')}>查看上次结果</button>}
            {!state.closed&&<button className={styles.primary} onClick={()=>show('query')}>调查此处 →</button>}
          </div>
        </div></article>
      </div>
    </div>
    {dialog==='query'&&!state.closed&&<GameDialog title="准备调查" subtitle={currentPlace.title} onClose={()=>close()}>
      <form onSubmit={event=>{event.preventDefault();search()}}>
        <fieldset className={styles.queryFields} disabled={!!busy}>
          {place==='counterexample'&&opponents.length>0&&<><label className={styles.fieldLabel} htmlFor="investigation-claim">选择对手论点</label>
            <select id="investigation-claim" value={picked?.id??''} onChange={event=>editQuery({selectedClaim:event.target.value,goal:opponents.find(c=>c.id===event.target.value)?.text??''})}>
              <option value="">自己填写</option>{opponents.map(claim=><option value={claim.id} key={claim.id}>{claim.text}</option>)}
            </select></>}
          <label className={styles.fieldLabel} htmlFor="ui-research-goal">{goals[place]}</label>
          <textarea id="ui-research-goal" rows={2} value={edits?.goal??goal} maxLength={6000} onChange={event=>editQuery({goal:event.target.value,...(place==='counterexample'?{selectedClaim:event.target.value===picked?.text?picked.id:''}:{})})}/>
          <label className={styles.fieldLabel} htmlFor="ui-research-keywords">检索关键词 <small>{place==='archive'?'可编辑':'选填，留空由 AI 建议'}</small></label>
          <input id="ui-research-keywords" value={keywords} maxLength={160} onChange={event=>editQuery({keywords:event.target.value})}/>
          <div className={styles.keywordChips}>{guide.keywords.slice(0,3).map(word=><button type="button" key={word} onClick={()=>editQuery({keywords:word})}>{word}</button>)}</div>
          <button type="button" className={styles.secondary} disabled={!!busy||!goal} onClick={suggest}>让 AI 建议关键词</button>
        </fieldset>
        <div className={styles.composerBottom}><button className={styles.textButton} type="button" onClick={pause}>← 返回大厅</button>
          <button className={styles.primary} disabled={!!busy||!(place==='archive'?keywords.trim():goal)}>开始调查 →</button></div>
        {busy&&<p role="status">{busy}…</p>}{area.error&&<p role="alert">{area.error}</p>}
      </form>
    </GameDialog>}
    {(dialog==='results'||dialog==='interview'&&!witness)&&<GameDialog title="调查所得" subtitle={currentPlace.title+'/ 结果'} onClose={()=>close()} className={wallStyles.dialog}>
      {(busy||area.error)&&<div className={wallStyles.record}>{busy&&<p role="status">{busy}…</p>}{area.error&&<p role="alert">{area.error}</p>}</div>}
      {result?<InvestigationResults key={area.stamp?.id??place} area={area} result={result} collected={state.collectedIds} busy={!!busy} closed={state.closed}
        legacyCardIds={game?.lines.flatMap(line=>line.evidence?[]:line.cardIds??[])??[]} patch={patch} collect={collectCard}
        uncollect={id=>dispatch({type:'uncollect',id})} ask={ask} openInterview={openInterview} actions={resultActions}/>
        :<div className={wallStyles.record}><p>可到证物管理室查看此前的搜索记录。</p>{state.evidenceCards.filter(card=>legacyIds.includes(card.id)).map(card=><p key={card.id}>{card.title}</p>)}<div className={styles.resultsBottom}>{resultActions}</div></div>}
    </GameDialog>}
    {dialog==='interview'&&witness&&<WitnessInterview key={witness.id} witness={witness} suggestions={result?.witnessQuestions?.[witness.id]??[]} turns={area.turns[witness.id]??[]}
      draft={area.witnessDrafts?.[witness.id]??''} busy={busy} error={area.error} closed={state.closed}
      onBack={()=>close('results')} onDraft={value=>patch({witnessDrafts:{...area.witnessDrafts,[witness.id]:value}})}
      onSend={question=>ask([witness],witness.id,question)} onCollect={quote=>testimony(witness,quote)}
      isCollected={quote=>!!matchingTestimony(game?.cards??preCards,witness,quote)}/>}
  </section>
}
