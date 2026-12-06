import {useEffect,useId,useRef,useState,type FormEvent,type ReactNode} from 'react'
import type {Card,SourceCard} from '../../types'
import {opponentTargets} from '../../lib/game'
import {sourceCardSchema} from '../../lib/game-input'
import {recordSearch,searchStamp} from '../../lib/search-history'

import {investigationReplySchema,investigationResultSchema} from '../../lib/investigation-input'
import {AssetSlot,GameDialog,type ViewProps} from './components'
import {skeletonAssets} from './assets'
import HallReturnBadge from './HallReturnBadge'
import {ArchiveIcon,type ArchiveIconName} from './archive-ui'
import {getSearchGuide,places} from './fixtures'
import {useLive} from './live-context'
import witnessStyles from './witness-investigation-results.module.css'
import InvestigationResults from './InvestigationResults'
import WitnessInterview from './WitnessInterview'
import {emptyPlaceWorkspace,findInvestigationDraft,saveInvestigationDraft,type InquiryResult,type PlaceWorkspace,type SearchScope} from './investigation-workspace'
import type {PlaceId} from './state'
import styles from './ui-skeleton.module.css'
import wallStyles from './investigation-evidence-wall.module.css'
import inv from './investigation.module.css'

const goalFields:Record<PlaceId,{label:string;hint:string;placeholder:string}>={
  archive:{label:'调查主题',hint:'希望通过资料核实的核心问题',placeholder:'输入你想核实的问题或材料主题'},
  witness:{label:'访谈主题',hint:'想了解哪类亲历者的具体经历',placeholder:'说明想听哪类亲历者讲述哪些经历'},
  counterexample:{label:'待检验论点',hint:'可保留所选原句，或按调查目的调整表述',placeholder:'填写需要检验边界或反例的论点原句'},
  forum:{label:'比较议题',hint:'想比较不同立场与评价尺度的问题',placeholder:'输入希望对比的具体争议问题'},
}

const placeIcons:Record<PlaceId,ArchiveIconName>={
  archive:'book',
  witness:'interview',
  counterexample:'search',
  forum:'exchange',
}

function ParchmentBackdrop(){
  return <div className={inv.paperArt} aria-hidden="true">
    <div className={inv.paperEdges}/>
    <div className={inv.paperBlend}/>
  </div>
}

function deriveKeywordSuggestions(guideKeywords:string[],goalText:string){
  const normalizedGoal=goalText.trim()
  const unique=[...new Set(guideKeywords.map(word=>word.trim()).filter(Boolean))]
  const concise=unique.filter(word=>word!==normalizedGoal&&word.length<=26&&!/[？?。！!]$/.test(word))
  const chips=(concise.length?concise:unique).slice(0,4)
  const defaultArchiveKeyword=concise[0]??unique[0]??''
  return {chips,defaultArchiveKeyword}
}

function InvestigationQueryDialog({
  placeTitle,
  onClose,
  children,
}:{
  placeTitle:string
  onClose:()=>void
  children:(requestClose:()=>void)=>ReactNode
}){
  const dialogRef=useRef<HTMLDialogElement>(null)
  const timerRef=useRef<number|undefined>(undefined)
  const titleId=useId()
  const [closing,setClosing]=useState(false)

  useEffect(()=>{
    const element=dialogRef.current
    const trigger=document.activeElement
    element?.showModal()
    return ()=>{
      window.clearTimeout(timerRef.current)
      element?.close()
      if(trigger instanceof HTMLElement&&trigger.isConnected)trigger.focus({preventScroll:true})
    }
  },[])

  function requestClose(){
    if(closing)return
    setClosing(true)
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      onClose()
      return
    }
    timerRef.current=window.setTimeout(onClose,170)
  }

  return <dialog
    ref={dialogRef}
    className={inv.queryDialog}
    data-investigation-query-dialog
    data-closing={closing}
    aria-labelledby={titleId}
    onCancel={event=>{event.preventDefault();requestClose()}}
    onKeyDown={event=>{
      if(closing){event.preventDefault();return}
      if(event.key!=='Tab')return
      const controls=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button,input,textarea,select,a[href],summary,[tabindex]'))
        .filter(element=>element.tabIndex>=0&&!element.matches(':disabled')&&element.getClientRects().length>0)
      const first=controls[0],last=controls.at(-1)
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
    }}
  >
    <div className={inv.queryCard}>
      <div className={inv.evidenceCardArt} data-evidence-card-art aria-hidden="true">
        <img className={inv.evidenceCardImg} src={skeletonAssets.evidencePaper.src!} alt="" decoding="sync" draggable={false}/>
      </div>
      <header className={inv.queryHeader}>
        <div>
          <span className={inv.queryEyebrow}>{placeTitle} · 调查申请单</span>
          <h2 id={titleId}>准备调查</h2>
        </div>
        <button className={inv.closePaper} type="button" disabled={closing} onClick={requestClose} aria-label="关闭准备调查">
          <span aria-hidden="true">×</span>
        </button>
      </header>
      {children(requestClose)}
    </div>
  </dialog>
}

async function request(body:unknown,signal:AbortSignal,operation?:string,attempt=1){
  const response=await fetch('/api/investigate',{method:'POST',headers:{'Content-Type':'application/json',...(operation&&{'x-zhiyou-operation':operation,'x-zhiyou-attempt':String(attempt)})},signal,body:JSON.stringify(body)})
  const data=await response.json()
  if(!response.ok)throw new Error(data.error||'服务暂不可用，请重试。')
  return data
}

export default function InvestigationView({state,dispatch,playSound}:ViewProps & {playSound:(cue:'footsteps')=>void}){
  const {game,draft,prepared,setHistory,collectCard,preCards,investigationWorkspace,setInvestigationWorkspace,requestSignal,requestIsCurrent,conflict}=useLive()
  const {place,dialog}=state.research
  const currentPlace=places.find(item=>item.id===place)!
  const selected=game?.claims.find(claim=>claim.id===draft.target&&claim.topic===game.topic&&claim.status==='有效')
  const guide=getSearchGuide(state,{target:selected?.text,directions:prepared?.discussion.directions})
  const {topic}=guide
  const draftScope={topic,issue:game?.issue}
  const area=investigationWorkspace[place]??emptyPlaceWorkspace
  const edits=findInvestigationDraft(area,draftScope)
  const opponents=game?opponentTargets(game):[]
  const picked=opponents.find(claim=>claim.id===(edits?.selectedClaim??draft.target))
  const goal=(edits?.goal??(place==='counterexample'?picked?.text??'':guide.goal)).trim()
  const {chips:recommendedKeywords,defaultArchiveKeyword}=deriveKeywordSuggestions(guide.keywords,goal)
  const defaultKeywords=place==='archive'?defaultArchiveKeyword:''
  const keywords=edits?.keywords??defaultKeywords
  const recommendedPlace=places.find(item=>item.id===guide.place)!
  const result=area.result
  const candidate=place==='witness'?result?.candidates?.find(card=>card.id===area.selectedSource):undefined
  const witness=candidate&&(area.witnessSources?.[candidate.id]??candidate)
  const [busy,setBusy]=useState('')
  const [aiSuggestion,setAiSuggestion]=useState<{query:string;applied:boolean}|null>(null)
  const searchRetry=useRef<{key:string;stamp:ReturnType<typeof searchStamp>;attempt:number}|null>(null)
  const analysisAttempts=useRef<{id:string;attempt:number}|null>(null)
  const pending=useRef<AbortController|null>(null)
  useEffect(()=>{
    const preload=skeletonAssets.evidencePaper.src
    if(preload){const img=new Image();img.src=preload}
    return ()=>{pending.current?.abort();pending.current=null}
  },[])
  useEffect(()=>{setAiSuggestion(null)},[place,dialog])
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
    pending.current?.abort();pending.current=null;setBusy('');setAiSuggestion(null);show(next)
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
    const hadCustomKeywords=Boolean(edits?.keywords?.trim()&&edits.keywords.trim()!==defaultKeywords)
    void run('正在拟关键词',async signal=>{
      const data=await request({...scope,place,operation:'suggest'},signal)
      signal.throwIfAborted()
      const proposed=typeof data.query==='string'?data.query.trim():''
      if(!proposed)return
      if(!hadCustomKeywords||proposed===keywords.trim()){
        editQuery({keywords:proposed})
        setAiSuggestion({query:proposed,applied:true})
      }else{
        setAiSuggestion({query:proposed,applied:false})
      }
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
  function handleQuerySubmit(event:FormEvent){
    event.preventDefault()
    search()
  }

  const legacyRecord=state.searchHistory.find(record=>record.id===state.research.currentRecordId&&record.place===place)
  const legacyIds=result?[]:legacyRecord?.evidenceIds??[]
  const statusLabel=state.closed?'只读档案':state.courtHasOpened?'庭审已暂停':'尚未开庭'
  const fieldMeta=goalFields[place]
  const resultActions=<>
    {!state.closed&&!!result?.sources.length&&['analysis_error','unprocessed'].includes(result.status)&&<button disabled={!!busy} onClick={retry}>重新整理</button>}
    {!state.closed&&<button disabled={!!busy} onClick={()=>show('query')}>调整调查 →</button>}
    <button onClick={pause}>返回大厅 →</button>
  </>

  return <section className={inv.stage} aria-label="调查取证" data-investigation-stage data-place={place}>
    <div key={place} className={inv.sceneLayer} data-scene={place}>
      <AssetSlot name={place} className={inv.sceneBackdrop}/>
    </div>
    <div className={inv.sceneScrim} aria-hidden="true"/>

    <div className={inv.layout}>
      <div className={inv.leftRail}>
        <header key={`heading-${place}`} className={inv.sceneHeading}>
          <div className={inv.statusRow}>
            <span>{statusLabel}</span>
            <i className={inv.statusRule} aria-hidden="true"/>
          </div>
          <h1>{currentPlace.title}</h1>
          <p>{currentPlace.description}</p>
        </header>

        <aside className={inv.sceneMovement} aria-label="场景移动">
          <div className={inv.directoryCaption} aria-hidden="true">调查地点</div>
          <nav className={inv.locationList} aria-label="调查地点">
            {places.map(item=><button
              key={item.id}
              type="button"
              className={inv.locationItem}
              aria-pressed={place===item.id}
              onClick={()=>{playSound('footsteps');dispatch({type:'research',patch:{place:item.id,dialog:null}})}}
            >
              <ArchiveIcon name={placeIcons[item.id]}/>
              <span className={inv.locationCopy}>
                <strong>{item.title}</strong>
                <em>{item.kind}</em>
              </span>
              <i className={inv.locationMark} aria-hidden="true"/>
            </button>)}
          </nav>
          <div className={inv.returnHallWrap}>
            <HallReturnBadge onReturn={pause}/>
          </div>
        </aside>
      </div>

      <article className={inv.briefPaper} aria-label="调查手记" data-investigation-brief>
        <ParchmentBackdrop/>
        <header className={inv.briefHeader}>
          <h2>调查手记</h2>
          <span className={inv.briefMeta}>案卷 {state.activeCase.number}</span>
        </header>
        <div className={inv.briefBody} tabIndex={0} aria-label="调查手记内容">
          <div className={inv.briefSummary}>
            <div className={inv.briefField}>
              <span className={inv.briefLabel}>本案议题</span>
              <p className={inv.briefTopic}>{topic}</p>
            </div>
            <div className={inv.briefField}>
              <span className={inv.briefLabel}>当前争议</span>
              <p className={inv.briefText}>{state.courtHasOpened?scope.argument:'首次开庭后形成争议焦点。'}</p>
            </div>
          </div>

          <section className={inv.briefQuestionBox} aria-label="待证问题">
            <span className={inv.briefQuestionLabel}>待证问题</span>
            <p className={inv.briefQuestionText}>{goal||guide.goal}</p>
          </section>

          <section className={inv.briefRecommendation} aria-label="建议调查地点">
            <div className={inv.recommendHeader}>
              <span className={inv.recommendMarker} aria-hidden="true">◇</span>
              <span>建议调查地点：</span>
              <strong className={inv.recommendPlace}>{recommendedPlace.title}</strong>
              {recommendedPlace.id===place&&<span className={inv.recommendCurrentNote}>（当前所在地点）</span>}
            </div>
            <p className={inv.recommendReason}>{guide.prompt}</p>
            {recommendedPlace.id!==place&&<div className={inv.recommendActionRow}>
              <button
                type="button"
                className={inv.recommendJump}
                onClick={()=>dispatch({type:'research',patch:{place:recommendedPlace.id,dialog:null}})}
              >
                <span>切换至{recommendedPlace.title}</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>}
          </section>
        </div>
        <footer className={inv.briefFooter}>
          {(result||legacyRecord)&&<button type="button" className={inv.paperSecondary} onClick={()=>show('results')}>
            <ArchiveIcon name="book"/>
            <span>查看上次结果</span>
          </button>}
          {!state.closed&&<button type="button" className={inv.paperPrimary} aria-label="调查此处 →" onClick={()=>show('query')}>
            <ArchiveIcon name="search"/>
            <span>调查此处</span>
          </button>}
        </footer>
      </article>
    </div>

    {dialog==='query'&&!state.closed&&<InvestigationQueryDialog placeTitle={currentPlace.title} onClose={()=>close()}>
      {requestClose=><form className={inv.queryForm} onSubmit={handleQuerySubmit}>
        <div className={inv.queryBody} tabIndex={0} aria-label="调查申请内容">
          <fieldset className={inv.queryFieldset} disabled={!!busy}>
            {place==='counterexample'&&opponents.length>0&&<div className={inv.formSection}>
              <label className={inv.formLabel} htmlFor="investigation-claim">
                <span>选择对手论点</span>
                <small>从庭审记录中选取原始论点，或选「自己填写」</small>
              </label>
              <div className={inv.selectWrap}>
                <select
                  id="investigation-claim"
                  className={inv.paperSelect}
                  value={picked?.id??''}
                  onChange={event=>editQuery({selectedClaim:event.target.value,goal:opponents.find(c=>c.id===event.target.value)?.text??''})}
                >
                  <option value="">自己填写</option>
                  {opponents.map(claim=><option value={claim.id} key={claim.id}>{claim.text}</option>)}
                </select>
                <svg className={inv.selectChevron} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m4 6 4 4 4-4"/>
                </svg>
              </div>
            </div>}

            <div className={inv.formSection}>
              <label className={inv.formLabel} htmlFor="ui-research-goal">
                <span>{fieldMeta.label}</span>
                <small>{fieldMeta.hint}</small>
              </label>
              <textarea
                id="ui-research-goal"
                className={inv.paperTextarea}
                rows={2}
                value={edits?.goal??goal}
                maxLength={6000}
                placeholder={fieldMeta.placeholder}
                onChange={event=>editQuery({goal:event.target.value,...(place==='counterexample'?{selectedClaim:event.target.value===picked?.text?picked.id:''}:{})})}
              />
            </div>

            <div className={inv.formSection}>
              <div className={inv.formLabelRow}>
                <label className={inv.formLabel} htmlFor="ui-research-keywords">
                  <span>{place==='archive'?'检索关键词':'检索关键词（选填）'}</span>
                  <small>{place==='archive'?'多个词以空格分隔':'留空时由 AI 辅助拟定'}</small>
                </label>
                <button
                  type="button"
                  className={inv.aiAssistButton}
                  disabled={!!busy||!goal}
                  onClick={suggest}
                  title="由 AI 根据调查主题辅助拟定知乎检索关键词"
                >
                  <ArchiveIcon name="insight"/>
                  <span>{busy==='正在拟关键词'?'正在拟定…':'AI 辅助拟定'}</span>
                </button>
              </div>
              <input
                id="ui-research-keywords"
                className={inv.paperInput}
                value={keywords}
                maxLength={160}
                placeholder="输入用于知乎检索的关键词，多个词可用空格分隔"
                onChange={event=>{setAiSuggestion(null);editQuery({keywords:event.target.value})}}
              />
              {aiSuggestion&&!aiSuggestion.applied&&<div className={inv.aiProposal} role="status">
                <span className={inv.aiProposalCopy}>AI 辅助拟定建议：<strong>{aiSuggestion.query}</strong></span>
                <div className={inv.aiProposalActions}>
                  <button type="button" className={inv.aiProposalApply} onClick={()=>{editQuery({keywords:aiSuggestion.query});setAiSuggestion({query:aiSuggestion.query,applied:true})}}>替换当前词</button>
                  <button type="button" className={inv.aiProposalDismiss} onClick={()=>setAiSuggestion(null)}>保留原词</button>
                </div>
              </div>}
              {aiSuggestion?.applied&&<p className={inv.aiNote} role="status">已由 AI 根据当前调查主题辅助拟定检索词，你可以继续检查或编辑。</p>}
            </div>

            {recommendedKeywords.length>0&&<div className={inv.recommendedBlock}>
              <span className={inv.recommendedLabel}>建议检索词</span>
              <div className={inv.keywordIndexList} role="group" aria-label="建议检索词">
                {recommendedKeywords.map(word=><button
                  type="button"
                  key={word}
                  className={inv.keywordIndexTag}
                  aria-pressed={keywords.trim()===word}
                  onClick={()=>{setAiSuggestion(null);editQuery({keywords:word})}}
                >
                  <i className={inv.tagDot} aria-hidden="true"/>
                  <span>{word}</span>
                </button>)}
              </div>
            </div>}
          </fieldset>

          {(busy||area.error)&&<div className={inv.queryFeedback}>
            {busy&&<p className={inv.statusText} role="status">{busy}…</p>}
            {area.error&&<p className={inv.errorText} role="alert">{area.error}</p>}
          </div>}
        </div>

        <footer className={inv.queryFooter}>
          <button type="button" className={inv.paperSecondary} onClick={requestClose}>
            <ArchiveIcon name="back"/>
            <span>返回调查场景</span>
          </button>
          <button
            type="submit"
            className={inv.paperPrimary}
            aria-label="开始调查 →"
            disabled={!!busy||!(place==='archive'?keywords.trim():goal)}
          >
            <ArchiveIcon name="search"/>
            <span>{busy==='正在检索'?'正在检索…':'开始调查'}</span>
          </button>
        </footer>
      </form>}
    </InvestigationQueryDialog>}

    {(dialog==='results'||dialog==='interview'&&!witness)&&<GameDialog title="调查所得" subtitle={currentPlace.title+'/ 结果'} onClose={()=>close()} hideHeader={!!result?.candidates?.length} className={result?.candidates?.length?witnessStyles.dialog:wallStyles.dialog}>
      {(busy||area.error)&&<div className={wallStyles.record}>{busy&&<p role="status">{busy}…</p>}{area.error&&<p role="alert">{area.error}</p>}</div>}
      {result?<InvestigationResults caseTitle={state.activeCase.title} onClose={()=>close()} key={area.stamp?.id??place} area={area} result={result} collected={state.collectedIds} busy={!!busy} closed={state.closed}
        legacyCardIds={game?.lines.flatMap(line=>line.evidence?[]:line.cardIds??[])??[]} patch={patch} collect={collectCard}
        uncollect={id=>dispatch({type:'uncollect',id})} ask={ask} openInterview={openInterview} actions={resultActions}/>
        :<div className={wallStyles.record}><p>可到证物管理室查看此前的搜索记录。</p>{state.evidenceCards.filter(card=>legacyIds.includes(card.id)).map(card=><p key={card.id}>{card.title}</p>)}<div className={styles.resultsBottom}>{resultActions}</div></div>}
    </GameDialog>}
    {dialog==='interview'&&witness&&<WitnessInterview caseTitle={state.activeCase.title} topic={state.deepenedQuestion??state.activeCase.question} key={witness.id} witness={witness} suggestions={result?.witnessQuestions?.[witness.id]??[]} turns={area.turns[witness.id]??[]}
      draft={area.witnessDrafts?.[witness.id]??''} busy={busy} error={area.error} closed={state.closed}
      onBack={()=>close('results')} onDraft={value=>patch({witnessDrafts:{...area.witnessDrafts,[witness.id]:value}})}
      onSend={question=>ask([witness],witness.id,question)} onCollect={quote=>testimony(witness,quote)}
      isCollected={quote=>!!matchingTestimony(game?.cards??preCards,witness,quote)}/>}
  </section>
}
