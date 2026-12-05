'use client'

import {useEffect, useRef, useState} from 'react'
import Link from 'next/link'
import Scene from '../Scene'
import {begin, applyMove, decide, emptyMove} from '../../lib/game'
import type {Reply} from '../../types'
import GameEffectOverlay from './GameEffectOverlay'
import {effectConfig, effectKinds, type EffectEvent, type EffectKind, type FinishReason} from './effect-config'
import {effectForMove, effectForDecision} from './effect-adapter'
import {preloadEffects, type AssetStatus} from './effect-assets'
import {useGameEffects, useReducedMotion} from './useGameEffects'
import styles from './preview.module.css'

export default function EffectPreview() {
  const [lastKind, setLastKind] = useState<EffectKind>('objection')
  const [speed, setSpeed] = useState(1)
  const [reduced, setReduced] = useState(false)
  const reducedActual = useReducedMotion(reduced)
  const [background, setBackground] = useState('scene')
  const [paused, setPaused] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [width, setWidth] = useState(0)
  const [shade, setShade] = useState(-1)
  const [assets, setAssets] = useState<Partial<Record<EffectKind, AssetStatus>>>({})
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [message, setMessage] = useState('直接预览与业务模拟均使用演示数据，不访问接口或正式存档。')
  const [log, setLog] = useState<{id:string; reason:FinishReason}[]>([])
  const counter = useRef(0)
  const started = useRef(0)
  const generation = useRef(0)
  const delayed = useRef<ReturnType<typeof setTimeout> | null>(null)
  const effects = useGameEffects((id, reason) => {
    setLog(previous => [{id, reason}, ...previous].slice(0, 8))
  })

  useEffect(() => preloadEffects((kind, status) => setAssets(previous => ({...previous, [kind]:status}))), [loadAttempt])
  useEffect(() => {
    if (!effects.event) return
    started.current = performance.now()
    setElapsed(0)
    const timer = setInterval(() => setElapsed(Math.round(performance.now() - started.current)), 40)
    return () => clearInterval(timer)
  }, [effects.event?.id])
  useEffect(() => () => {generation.current++; if (delayed.current) clearTimeout(delayed.current)}, [])

  function nextId(prefix = 'preview') {return `${prefix}-${++counter.current}`}
  function play(kind: EffectKind) {
    setPaused(false)
    setLastKind(kind)
    const accepted = effects.play({id:nextId(), kind})
    setMessage(accepted ? `预览：${effectConfig[kind].label}` : '等待队列已满，最多保留三个待播演出。')
  }
  function pause() {
    generation.current++
    effects.cancel()
    setPaused(true)
    setMessage('已模拟暂停调查：当前与待播演出全部取消，晚到响应将被丢弃。')
  }
  function acceptMock(event: EffectEvent | null, text: string) {
    if (paused) {setMessage('当前处于模拟暂停，请先恢复预览。'); return}
    setMessage(text)
    if (event) {effects.play(event); setLastKind(event.kind)}
  }
  function mockObjection(sustained: boolean) {
    const game = begin('正方', '')
    const move = {...emptyMove, action:'异议', target:'opponent-0', text:'这个结论是否缺少比较条件？'}
    const reply: Reply = {reason:'演示裁判结果', dialogue:'演示对话', emotion:'neutral', events:[], proposal:null, mode:'演示', sustained}
    applyMove(game, move, reply) // Mirrors the real bridge order: commit first, visual event second.
    acceptMock(effectForMove(nextId('mock-object'), game, move, reply), sustained ? '演示：已接纳且异议成立，播放异议。' : '演示：异议不成立，不播放。')
  }
  function mockDecision(decision: string) {
    const before = {...begin('正方', ''), pending:{discovery:'演示发现：需要比较具体机会', quote:'演示依据：双方讨论了指导资源差异', question:'如何比较两个具体的发展机会？'}}
    const after = decide(before, before.pending, decision)
    acceptMock(effectForDecision(nextId('mock-decision'), before, after, decision), `演示：${decision}${decision === '接受逆转' ? '，提交新辩题后播放。' : '，不播放。'}`)
  }
  function mockLate() {
    if (delayed.current) clearTimeout(delayed.current)
    const expected = generation.current
    setMessage('演示响应将在 1 秒后返回；现在可点“取消 / 模拟暂停”验证旧响应被丢弃。')
    delayed.current = setTimeout(() => {
      delayed.current = null
      if (generation.current !== expected || paused) {setMessage('演示：晚到响应已丢弃，没有产生演出事件。'); return}
      effects.play({id:nextId('mock-late'), kind:'press'})
      setMessage('演示响应在有效阶段返回，播放追问。')
    }, 1000)
  }
  function duplicate() {
    if (paused) {setMessage('当前处于模拟暂停，请先恢复预览。'); return}
    const event: EffectEvent = {id:'preview-dedup-fixed', kind:'press'}
    const first = effects.play(event)
    const second = effects.play(event)
    setMessage(`同一 ID 连续发送：第一次${first ? '接纳' : '去重'}，第二次${second ? '接纳' : '去重'}。本页生命周期内只播放一次。`)
  }

  const current = effects.event ? effectConfig[effects.event.kind] : null
  return <main className={styles.page}>
    <header className={styles.header}>
      <div><Link href="/">知有异议</Link><h1>特殊演出测试</h1><p>演示数据 · 独立预览，不连接大模型或知乎 API</p><nav aria-label="视觉开发导航"><Link href="/dev/ui">UI Gallery</Link>　<Link href="/dev/scenes">场景工作台</Link></nav></div>
      <div className={styles.readout} aria-live="off"><strong>{paused ? '已暂停' : current ? `播放中 · ${current.label}` : '待机'}</strong>
        <span>耗时 {elapsed} ms · 等待 {effects.queued} / 3</span><span>当前事件：{effects.event?.id ?? '无'}</span></div>
    </header>

    <section className={styles.stageSection} aria-label="演出预览舞台">
      <div className={styles.stage} data-background={background}>
        {background === 'scene' ? <div className={styles.scene}><Scene emotion="thoughtful"/></div>
          : <span className={styles.emptyScene}>纯色透明边缘检查</span>}
        <div className={styles.dialogue}><small>对席律师 · 闻砚（演示）</small><p>先把条件摆在一起，再看结论是否成立。</p></div>
        <GameEffectOverlay event={effects.event} onFinish={effects.finish} speed={speed} reducedMotion={reduced}
          width={width || undefined} shade={shade < 0 ? undefined : shade} assetReloadKey={loadAttempt}/>
      </div>
      <p className={styles.caption}>16:9 舞台 · 使用项目现有 Scene / counsel.svg，尚未接入正式 PNG 法庭与角色组合</p>
    </section>

    <section className={styles.controls} aria-label="直接预览控制">
      <h2>直接预览</h2>
      <div className={styles.buttons}>{effectKinds.map(kind => <button key={kind} onClick={() => play(kind)}>{effectConfig[kind].label}</button>)}
        <button onClick={() => play(lastKind)}>重播上一个</button><button disabled={!effects.event} onClick={effects.skip}>跳过</button>
        <button onClick={pause}>取消 / 模拟暂停</button><button disabled={!paused} onClick={() => {setPaused(false); setMessage('已恢复预览，不重播暂停前的事件。')}}>恢复预览</button></div>
      <div className={styles.settings}>
        <label>播放速度<select value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value={.5}>0.5×</option><option value={1}>1×</option><option value={1.5}>1.5×</option></select></label>
        <label>测试背景<select value={background} onChange={event => setBackground(event.target.value)}><option value="scene">现有庭审场景</option><option value="dark">深色</option><option value="light">浅色</option></select></label>
        <label className={styles.checkbox}><input type="checkbox" checked={reduced} onChange={event => setReduced(event.target.checked)}/>减少动态效果{reducedActual && !reduced ? '（系统已开启）' : ''}</label>
        <label>图片宽度 {width ? `${width}%` : '按配置'}<input type="range" min="30" max="90" value={width || effectConfig[effects.event?.kind ?? lastKind].width} onChange={event => setWidth(Number(event.target.value))}/></label>
        <label>遮罩强度 {shade < 0 ? '按配置' : shade.toFixed(2)}<input type="range" min="0" max=".35" step=".01" value={shade < 0 ? effectConfig[effects.event?.kind ?? lastKind].shade : shade} onChange={event => setShade(Number(event.target.value))}/></label>
        <button onClick={() => {setWidth(0); setShade(-1); setSpeed(1)}}>还原调试参数</button>
      </div>
      <p role="status" className={styles.message}>{message}</p>
    </section>

    <section className={styles.controls} aria-label="业务触发模拟">
      <h2>业务触发模拟 <small>仅本页模拟，不调用真实服务</small></h2>
      <div className={styles.buttons}><button onClick={() => mockObjection(true)}>模拟有效异议</button><button onClick={() => mockObjection(false)}>模拟无效异议</button>
        <button onClick={() => mockDecision('接受逆转')}>模拟接受逆转</button><button onClick={() => mockDecision('保留原辩题')}>模拟保留原辩题</button><button onClick={() => mockDecision('暂时搁置')}>模拟搁置逆转</button>
        <button onClick={duplicate}>同一 ID 发送两次</button><button onClick={mockLate}>模拟晚到响应</button></div>
      <div className={styles.details}>
        <div><h3>素材加载 <button onClick={() => setLoadAttempt(value => value + 1)}>重试加载检查</button></h3>
          <ul className={styles.assetList}>{effectKinds.map(kind => <li key={kind}><strong>{effectConfig[kind].label}</strong><span>{({loaded:'已加载',error:'加载失败',loading:'加载中'} as const)[assets[kind] ?? 'loading']}</span><code>{effectConfig[kind].src}</code><small>{effectConfig[kind].durationMs} ms</small></li>)}</ul>
        </div>
        <div><h3>完成记录 <small>每个 ID 只回调一次</small></h3><ol className={styles.log}>{log.length ? log.map(item => <li key={item.id}><code>{item.id}</code>　{({completed:'完成',skipped:'跳过',cancelled:'取消'} as const)[item.reason]}</li>) : <li>播放后查看完成、跳过或取消记录。</li>}</ol></div>
      </div>
    </section>
  </main>
}
