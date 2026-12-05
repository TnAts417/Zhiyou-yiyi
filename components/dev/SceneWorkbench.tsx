'use client'

import {useEffect,useRef,useState,type ChangeEvent} from 'react'
import {assetIndex,backgrounds,characterAssets,characterLabels,type CharacterIdentity} from '../../lib/assets'
import {copySceneDefaults,sceneDefaults,sceneLabels,sceneSchema,sceneStorageKey,parseScenePresets,exportScenePresets,type SceneVisualConfig,type SpritePlacement} from '../../lib/visuals/scene-config'
import {SceneFrame} from '../scenes/SceneFrame'
import {GameButton,GameInput,DialogueBox,StatusTag,EvidenceCard} from '../ui'
import GameEffectOverlay from '../effects/GameEffectOverlay'
import {effectConfig,effectKinds,type EffectKind} from '../effects/effect-config'
import {useGameEffects} from '../effects/useGameEffects'
import {DevLayout} from './DevLayout'
import {NumberControl} from './NumberControl'
import {demoEvidence,longDialogue,shortDialogue} from './demo-data'
import styles from './dev.module.css'

export default function SceneWorkbench() {
  const [drafts,setDrafts]=useState(copySceneDefaults),[sceneId,setSceneId]=useState('courtroom')
  const [loaded,setLoaded]=useState(false),[message,setMessage]=useState('正在读取独立场景草稿…')
  const [json,setJson]=useState(''),[speed,setSpeed]=useState(1),[reduced,setReduced]=useState(false),[lastEffect,setLastEffect]=useState<EffectKind>('objection')
  const [showUI,setShowUI]=useState(true),[showDialogue,setShowDialogue]=useState(true),[showName,setShowName]=useState(true)
  const [showEvidence,setShowEvidence]=useState(false),[showActions,setShowActions]=useState(true),[showTop,setShowTop]=useState(true),[showStatus,setShowStatus]=useState(true)
  const [text,setText]=useState(shortDialogue),[speaker,setSpeaker]=useState('刘看山 · 律师'),[identity,setIdentity]=useState<CharacterIdentity>('defense')
  const [dialogueVariant,setDialogueVariant]=useState<'speaker'|'none'|'system'>('speaker')
  const [resolution,setResolution]=useState('current'),[zoom,setZoom]=useState(100),[guides,setGuides]=useState(false),[staticCheck,setStaticCheck]=useState(false)
  const nextId=useRef(0),effects=useGameEffects(),config=drafts[sceneId]
  useEffect(()=>{
    try{const stored=localStorage.getItem(sceneStorageKey);if(stored){const parsed=parseScenePresets(stored);setDrafts(previous=>({...previous,...Object.fromEntries(parsed.scenes.map(scene=>[scene.id,scene]))}));setMessage('已恢复独立场景草稿；未读取正式游戏存档。')}else setMessage('使用仓库默认配置；调参只保存在本页内存，点击保存后刷新可恢复。')}
    catch(error){setMessage(`无法恢复场景草稿，已使用默认值：${error instanceof Error?error.message:'存储不可用'}`)}
    setLoaded(true)
  },[])
  useEffect(()=>{effects.cancel()},[sceneId,effects.cancel])

  function update(change:Partial<SceneVisualConfig>){
    const result=sceneSchema.safeParse({...config,...change})
    if(!result.success){setMessage('参数无效，保留上次有效配置。');return}
    setDrafts(previous=>({...previous,[sceneId]:result.data}))
  }
  function updateSprite(id:string,change:Partial<SpritePlacement>){update({sprites:config.sprites.map(sprite=>sprite.id===id?{...sprite,...change}:sprite)})}
  function setCharacters(mode:string){
    const identities=mode==='none'?[]:mode==='both'?['defense','prosecution']:mode==='all'?['defense','judge','prosecution']:[mode]
    update({sprites:identities.map((character,index)=>config.sprites.find(sprite=>sprite.id===character)??{id:character,assetId:character+'-neutral',visible:true,xPercent:identities.length===1?50:identities.length===3?20+index*30:25+index*50,bottomPercent:12,heightPercent:character==='judge'?58:68,flipX:false,zIndex:3})})
  }
  function play(kind:EffectKind){setStaticCheck(false);setLastEffect(kind);const accepted=effects.play({id:`scene-preview-${++nextId.current}`,kind});if(!accepted)setMessage('等待队列已满，最多三个待播项。')}
  function save(){try{localStorage.setItem(sceneStorageKey,exportScenePresets(Object.values(drafts)));setMessage('已保存全部场景的独立调试预设；正式配置未改变。')}catch(error){setMessage(`保存失败，可继续调参并导出：${error instanceof Error?error.message:'存储不可用'}`)}}
  function reset(){setDrafts(previous=>({...previous,[sceneId]:structuredClone(sceneDefaults[sceneId])}));effects.cancel();setMessage('已恢复当前场景的仓库默认参数；需要保存才会更新本地预设。')}
  async function copy(){const value=exportScenePresets([config]);setJson(value);try{await navigator.clipboard.writeText(value);setMessage('已复制当前场景 JSON。')}catch{setMessage('自动复制不可用，JSON 已显示，可手动复制。')}}
  function download(){const value=exportScenePresets(Object.values(drafts));setJson(value);const url=URL.createObjectURL(new Blob([value],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='zhiyou-scene-presets-v1.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),0);setMessage('已导出全部场景 JSON；不会写入仓库配置。')}
  function importText(value:string){try{const parsed=parseScenePresets(value);const next=Object.fromEntries(parsed.scenes.map(scene=>[scene.id,scene]));setDrafts(previous=>({...previous,...next}));effects.cancel();setMessage(`已校验并导入 ${parsed.scenes.length} 个场景；尚未保存。`)}catch(error){setMessage(`导入失败，当前草稿未改变：${error instanceof Error?error.message:'无效 JSON'}`)}}
  async function importFile(event:ChangeEvent<HTMLInputElement>){const file=event.target.files?.[0];if(!file)return;if(file.size>100_000){setMessage('导入失败：文件超过 100KB。');return}try{const value=await file.text();setJson(value);importText(value)}catch{setMessage('读取文件失败，当前草稿未改变。')}event.target.value=''}
  const stageWidth=resolution==='current'?undefined:Number(resolution)
  const ui=showUI?<><div className={styles.stageTop}>{showTop&&<strong>{sceneLabels[sceneId]}</strong>}{showStatus&&<StatusTag tone="demo">开发演示</StatusTag>}</div>{showActions&&<div className={styles.stageActions}>{effectKinds.slice(0,3).map(kind=><GameButton key={kind} onClick={()=>play(kind)}>{effectConfig[kind].label}</GameButton>)}</div>}{showEvidence&&<div className={styles.stageEvidence}><EvidenceCard evidence={demoEvidence}/></div>}</>:null

  return <DevLayout title="场景组合工作台" description="真实素材、公共组件与现有演出；调试草稿与正式庭审完全隔离。">
    <p role="status" className={styles.notice}>{message}</p>
    <div className={styles.workbench}>
      <section className={styles.previewColumn} aria-label="场景预览与播放控制">
        <div className={styles.stageViewport}><div className={styles.stageSizing} style={{width:stageWidth?`${stageWidth}px`:'100%',maxWidth:`${zoom}%`}}>
          <SceneFrame config={config} guides={guides} dialogue={showUI&&showDialogue?<DialogueBox text={text} speaker={showName?speaker:undefined} identity={identity} variant={showName?dialogueVariant:dialogueVariant==='system'?'system':'none'} onContinue={()=>setMessage('继续按钮回调（演示），不推进轮次。')}/>:undefined}
            effects={<GameEffectOverlay event={effects.event} onFinish={effects.finish} speed={speed} reducedMotion={reduced}/>}>{ui}</SceneFrame>
        </div></div>
        <p>16:9 · {resolution==='current'?'当前容器':`${resolution}×${Math.round(Number(resolution)*9/16)} 设计基准，适配容器`} · {effects.event?`播放中：${effectConfig[effects.event.kind].label}`:'静止'} · 等待 {effects.queued}/3</p>
        <div className={styles.toolbar}>{effectKinds.map(kind=><GameButton key={kind} onClick={()=>play(kind)}>{effectConfig[kind].label}</GameButton>)}<GameButton onClick={()=>play(lastEffect)}>重播</GameButton><GameButton disabled={!effects.event} onClick={effects.skip}>跳过</GameButton><GameButton onClick={effects.cancel}>清除 / 模拟暂停</GameButton><GameButton selected={staticCheck} onClick={()=>{effects.cancel();setStaticCheck(value=>!value)}}>静态检查</GameButton></div>
        <div className={styles.toolbar}><label>播放速度<select aria-label="播放速度" value={speed} onChange={event=>setSpeed(Number(event.target.value))}>{[.25,.5,1,1.5,2].map(value=><option key={value} value={value}>{value}×</option>)}</select></label><label><input type="checkbox" checked={reduced} onChange={event=>setReduced(event.target.checked)}/>减少动态效果</label><label><input type="checkbox" checked={guides} onChange={event=>setGuides(event.target.checked)}/>安全区与锚点</label></div>
        <div className={styles.assetReview}><strong>素材核验提示</strong><p>律师与检察官各 5 张透明表情已接入，连同默认立绘及法官 3 张差分，均可在右侧独立预览。未提供的表情仍回退默认，不绑定正/反方立场；尺寸与锚点边界按当前 PNG 计算。</p><p>未找到独立桌面前景，背景已有家具；组合比例和遮挡供人工调优。本页不改原图。</p></div>
      </section>

      <aside className={styles.controls} aria-label="场景调参面板">
        <fieldset><legend>场景与背景</legend><label>场景<select aria-label="场景" value={sceneId} onChange={event=>setSceneId(event.target.value)}>{Object.keys(sceneDefaults).map(id=><option key={id} value={id}>{sceneLabels[id]}</option>)}</select></label><label>背景素材<select aria-label="背景素材" value={config.backgroundAssetId} onChange={event=>update({backgroundAssetId:event.target.value})}>{backgrounds.map(asset=><option key={asset.id} value={asset.id}>{asset.label}</option>)}</select></label><label>背景适配<select aria-label="背景适配" value={config.fit} onChange={event=>update({fit:event.target.value as 'cover'|'contain'})}><option value="cover">cover · 填满</option><option value="contain">contain · 完整</option></select></label>
          <NumberControl label="背景焦点 X %" value={config.focalXPercent} min={0} max={100} onChange={value=>update({focalXPercent:value})}/><NumberControl label="背景焦点 Y %" value={config.focalYPercent} min={0} max={100} onChange={value=>update({focalYPercent:value})}/>
        </fieldset>

        <fieldset><legend>人物与表情</legend><label>角色组合<select aria-label="角色组合" value={config.sprites.length===0?'none':config.sprites.length===3?'all':config.sprites.length===2?'both':assetIndex[config.sprites[0].assetId]?.identity??'none'} onChange={event=>setCharacters(event.target.value)}><option value="none">无角色</option><option value="defense">律师</option><option value="prosecution">检察官</option><option value="judge">法官</option><option value="both">律师 + 检察官</option><option value="all">三角色检查</option></select></label>
          {config.sprites.map(sprite=><div key={sprite.id} className={styles.spriteControl}><label>{characterLabels[assetIndex[sprite.assetId].identity!]}立绘<select aria-label={`${sprite.id}立绘`} value={sprite.assetId} onChange={event=>updateSprite(sprite.id,{assetId:event.target.value})}>{characterAssets.filter(asset=>asset.identity===assetIndex[sprite.assetId].identity).map(asset=><option key={asset.id} value={asset.id}>{asset.label}</option>)}</select></label>
            <label><input type="checkbox" checked={sprite.visible} onChange={event=>updateSprite(sprite.id,{visible:event.target.checked})}/>显示 {sprite.id}</label><label><input type="checkbox" checked={sprite.flipX} onChange={event=>updateSprite(sprite.id,{flipX:event.target.checked})}/>翻转 {sprite.id}（检查服饰及文字方向）</label>
            <NumberControl label={`${sprite.id} X %`} value={sprite.xPercent} min={0} max={100} onChange={value=>updateSprite(sprite.id,{xPercent:value})}/><NumberControl label={`${sprite.id} 底部基线 %`} value={sprite.bottomPercent} min={-20} max={70} onChange={value=>updateSprite(sprite.id,{bottomPercent:value})}/><NumberControl label={`${sprite.id} 高度 %`} value={sprite.heightPercent} min={10} max={120} onChange={value=>updateSprite(sprite.id,{heightPercent:value})}/><NumberControl label={`${sprite.id} 图层`} value={sprite.zIndex} min={1} max={9} onChange={value=>updateSprite(sprite.id,{zIndex:value})}/>
          </div>)}{config.sprites.length===0&&<p className={styles.hint}>当前场景没有人物，不强制所有房间双角色。</p>}
        </fieldset>

        <fieldset><legend>对话与公共 UI</legend><label><input type="checkbox" checked={showUI} onChange={event=>setShowUI(event.target.checked)}/>显示公共 UI</label>{[['对话框',showDialogue,setShowDialogue],['姓名牌',showName,setShowName],['顶部信息',showTop,setShowTop],['基本操作栏',showActions,setShowActions],['证据卡',showEvidence,setShowEvidence],['状态提示',showStatus,setShowStatus]].map(([label,checked,set])=><label key={String(label)}><input type="checkbox" checked={Boolean(checked)} onChange={event=>(set as (value:boolean)=>void)(event.target.checked)}/>{String(label)}</label>)}
          <label>对话样式<select aria-label="对话样式" value={dialogueVariant} onChange={event=>setDialogueVariant(event.target.value as typeof dialogueVariant)}><option value="speaker">角色对话</option><option value="none">无姓名对话</option><option value="system">系统提示</option></select></label><label>说话者身份<select aria-label="说话者身份" value={identity} onChange={event=>setIdentity(event.target.value as CharacterIdentity)}>{Object.entries(characterLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
          <GameInput label="说话者姓名" value={speaker} onChange={event=>setSpeaker(event.target.value)}/><div className={styles.row}><GameButton onClick={()=>setText(shortDialogue)}>短中文</GameButton><GameButton onClick={()=>setText(longDialogue)}>长中文</GameButton><GameButton onClick={()=>setText('')}>空文本</GameButton></div>
          <NumberControl label="对话框宽度 %" value={config.dialogue.widthPercent} min={40} max={96} onChange={value=>update({dialogue:{...config.dialogue,widthPercent:value}})}/><NumberControl label="对话框中心 X %" value={config.dialogue.xPercent} min={0} max={100} onChange={value=>update({dialogue:{...config.dialogue,xPercent:value}})}/><NumberControl label="对话框底部间距 %" value={config.dialogue.bottomPercent} min={0} max={70} onChange={value=>update({dialogue:{...config.dialogue,bottomPercent:value}})}/>
        </fieldset>

        <fieldset><legend>视口与缩放</legend><label>分辨率<select aria-label="分辨率" value={resolution} onChange={event=>setResolution(event.target.value)}><option value="current">当前容器</option>{[1920,1600,1280].map(value=><option key={value} value={value}>{value}×{value*9/16}</option>)}</select></label><NumberControl label="舞台缩放 %" value={zoom} min={40} max={100} onChange={setZoom}/><p className={styles.hint}>以 16:9 设计基准适配可见容器；真实窄窗口下控件转到舞台下方。只加载当前场景及所选人物。</p></fieldset>

        <fieldset><legend>保存与导入导出</legend><div className={styles.jsonActions}><GameButton disabled={!loaded} variant="primary" onClick={save}>保存场景预设</GameButton><GameButton onClick={reset}>恢复当前默认</GameButton><GameButton onClick={copy}>复制当前 JSON</GameButton><GameButton onClick={download}>导出全部 JSON</GameButton></div><label htmlFor="scene-json">场景 JSON（schemaVersion: 1）</label><textarea id="scene-json" className={styles.json} value={json} onChange={event=>setJson(event.target.value)} spellCheck={false}/><div className={styles.jsonActions}><GameButton onClick={()=>importText(json)}>校验并导入 JSON</GameButton><label>选择 JSON 文件<input type="file" accept=".json,application/json" onChange={importFile}/></label></div><p className={styles.hint}>保存键：{sceneStorageKey}。仅布局草稿，不含正式庭审记录。导入原子校验资源 ID、数值范围、场景数量及版本。确认导出后再交给 Codex 更新仓库默认配置。</p></fieldset>
      </aside>
    </div>
  </DevLayout>
}
