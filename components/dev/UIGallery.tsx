'use client'
import {useCallback,useState} from 'react'
import Link from 'next/link'
import {GameButton,GameIcon,GamePanel,GameModal,GameInput,GameTextarea,DialogueBox,SpeakerNameplate,StatusTag,CaseCard,StanceCard,LocationCard,EvidenceCard,EvidencePanel,AchievementBadge,AchievementToast,achievementNames,ReversalPreviewBlock,VerdictDocument} from '../ui'
import {DevLayout} from './DevLayout'
import {demoEvidence,demoVerdict,longDialogue,shortDialogue} from './demo-data'
import {assetIndex,characterAsset} from '../../lib/assets'
import {SceneFrame} from '../scenes/SceneFrame'
import {sceneDefaults} from '../../lib/visuals/scene-config'
import styles from './dev.module.css'

export default function UIGallery() {
  const [modal,setModal]=useState(false),[toast,setToast]=useState(false),[message,setMessage]=useState('开发演示：组件只回调，不修改正式游戏。')
  const [selected,setSelected]=useState(''),[dialogue,setDialogue]=useState(shortDialogue),[typed,setTyped]=useState(true),[narrow,setNarrow]=useState(false)
  const dismiss=useCallback(()=>setToast(false),[])
  return <DevLayout title="公共 UI 档案" description="同一套真实组件，检查中文内容、交互与边界状态。">
    <div className={styles.sectionNav}><a href="#theme">主题与字体</a><a href="#inputs">按钮与输入</a><a href="#dialogue">角色对话</a><a href="#panels">面板与弹窗</a><a href="#cards">卡片与来源</a><a href="#documents">成就与文书</a><GameButton onClick={()=>setNarrow(value=>!value)} selected={narrow}>小窗口预览</GameButton></div>
    <p role="status" className={styles.notice}>{message}</p>
    <div className={narrow?styles.narrow:''}>
      <section id="theme" className={styles.section}><h2>主题与字体</h2><code>GameTheme · styles/game-tokens.css</code>
        <div className={styles.swatches}>{[['surface','#252a31'],['panel','#343d48'],['brass','#b19b73'],['paper','#e2d9c8'],['defense','#526e89'],['prosecution','#965254']].map(([name,color])=><div key={name}><span style={{background:color}}/><strong>{name}</strong><small>{color}</small></div>)}</div>
        <h3 className={styles.serif}>消失的三年：条件、证据与新的问题</h3><p>正文使用本地系统中文字体。较长说明保持可读行宽；角色身份色与探索立场无绑定关系。</p>
        <div className={styles.row}><SpeakerNameplate name="刘看山 · 律师" identity="defense"/><SpeakerNameplate name="刘看山 · 检察官" identity="prosecution"/><SpeakerNameplate name="庭审记录官与很长的示例姓名用于边界测试" identity="judge"/></div>
      </section>

      <section id="inputs" className={styles.section}><h2>按钮与输入</h2><code>GameButton / GameIcon / GameInput / GameTextarea</code>
        <div className={styles.row}><GameButton variant="primary" onClick={()=>setMessage('主要按钮已点击（演示）')}>主要操作</GameButton><GameButton>次要操作</GameButton><GameButton variant="quiet">安静操作</GameButton><GameButton variant="action"><GameIcon name="objection"/>异议操作</GameButton><GameButton selected>已选择</GameButton><GameButton disabled>禁用</GameButton><GameButton loading onClick={()=>setMessage('不应触发')}>加载</GameButton><GameButton aria-label="调查图标按钮" onClick={()=>setMessage('调查图标按钮已点击')}><GameIcon name="investigate"/></GameButton></div>
        <p className={styles.hint}>悬停、按下及 Tab 可检查状态。loading / disabled 不触发操作。输入法组合期间 Enter 不提交；多行输入 Ctrl/⌘ + Enter 提交。</p>
        <div className={styles.grid}><GameInput label="检索输入" placeholder="中文输入法组合测试" onSubmitValue={value=>setMessage('输入提交：'+value)}/><GameInput label="错误输入" defaultValue="示例" error="请补充检索条件"/><GameInput label="禁用输入" disabled value="当前不可编辑"/><GameTextarea label="长中文输入" defaultValue={longDialogue.slice(0,220)} onSubmitValue={value=>setMessage(`多行提交 ${value.length} 字`)}/></div>
      </section>

      <section id="dialogue" className={styles.section}><h2>角色对话</h2><code>DialogueBox: variant / speaker / identity / text / typewriter / onContinue</code>
        <div className={styles.row}><GameButton onClick={()=>setDialogue(shortDialogue)}>短对话</GameButton><GameButton onClick={()=>setDialogue(longDialogue)}>长对话</GameButton><GameButton onClick={()=>setDialogue('')}>空对话</GameButton><GameButton selected={typed} onClick={()=>setTyped(value=>!value)}>打字机</GameButton></div>
        <div className={styles.stack}><DialogueBox text={dialogue} speaker="闻砚 · 用于检查的很长对席姓名" identity="prosecution" typewriter={typed} onContinue={()=>setMessage('继续回调（演示），未推进轮次')}/><DialogueBox text="没有姓名牌的普通对话。" variant="none"/><DialogueBox text="系统提示：庭审已暂停，演出不修改业务结果。" variant="system"/></div>
        <h3>背景与立绘公共组件</h3><p>SceneFrame / SceneBackground / CharacterSprite；thoughtful 表情解析：{characterAsset('defense','thoughtful')?.label}，未提供的表情仍回退默认。</p>
        <SceneFrame config={sceneDefaults.courtroom} dialogue={<DialogueBox text={shortDialogue} speaker="刘看山"/>}/>
      </section>

      <section id="panels" className={styles.section}><h2>面板与弹窗</h2><code>GamePanel / GameModal: focus trap, Esc, return focus</code><GamePanel title="当前论点" actions={<GameButton onClick={()=>setModal(true)}>打开弹窗</GameButton>}><p>此处为动态 DOM 内容。组件接收数据与回调，不提交观点。</p></GamePanel>
        <GameModal open={modal} title="公共弹窗 · 长文滚动检查" onClose={()=>setModal(false)} onConfirm={()=>{setModal(false);setMessage('已确认弹窗（演示）')}}><p>{longDialogue.repeat(3)}</p></GameModal>
      </section>

      <section id="cards" className={styles.section}><h2>卡片、证物与来源</h2><code>CaseCard / StanceCard / LocationCard / EvidenceCard / EvidencePanel / StatusTag</code>
        <div className={styles.grid}><CaseCard title="消失的三年" description="比较读研三年与工作三年的具体条件，不预设结论。" assetId="case-hall" selected={selected==='case'} onSelect={()=>setSelected('case')}/><StanceCard title="先为某个立场展开论证" description="角色身份和立场独立。" assetId="defense-neutral" selected={selected==='stance'} onSelect={()=>setSelected('stance')}/><LocationCard title="研究档案馆：用于检查折行的较长地点标题" description="调查入口视觉预览。" assetId="archive" selected={selected==='location'} onSelect={()=>setSelected('location')}/></div>
        <div className={styles.row}>{['有效论点','已修正','经验材料','演示数据','庭审暂停'].map((text,index)=><StatusTag key={text} tone={index===3?'demo':index===4?'paused':'neutral'}>{text}</StatusTag>)}</div>
        <div className={styles.grid}><EvidenceCard evidence={demoEvidence} onSelect={()=>setMessage('选择材料回调（演示），不会自动收录或举证')}/><EvidenceCard evidence={{...demoEvidence,id:'short',title:'少字段材料',summary:'',source:'',relevance:'',readScope:undefined}}/><EvidenceCard evidence={{...demoEvidence,id:'link',title:'来源链接状态预览',url:'https://www.zhihu.com/',author:'演示署名',date:'演示日期',readScope:'链接为平台首页，仅用于控件展示，非真实证据'}}/></div>
        <h3>多条材料与空列表</h3><div className={styles.grid}><EvidencePanel evidence={Array.from({length:4},(_,index)=>({...demoEvidence,id:'many-'+index,title:`演示材料 ${index+1}：${demoEvidence.title}`}))}/><EvidencePanel evidence={[]}/></div>
      </section>

      <section id="documents" className={styles.section}><h2>状态、成就与文书</h2><code>AchievementBadge / AchievementToast / ReversalPreviewBlock / VerdictDocument</code>
        <div className={styles.grid}>{achievementNames.map(name=><AchievementBadge key={name} name={name} unlocked reason="演示依据：由外部认知事件提供，不在组件内解锁或计分。"/>)}</div><GameButton onClick={()=>setToast(true)}>展示成就提示</GameButton><AchievementToast open={toast} name="发现者" reason="开发演示，不写入成就记录" onDismiss={dismiss}/>
        <div className={styles.stack}><ReversalPreviewBlock oldTopic="读研三年与工作三年各有什么价值？" proposal={{discovery:'演示发现：需要比较具体机会。',quote:'演示引用，非真实庭审证据。',question:'如何比较两个具体机会？'}} onDecide={decision=>setMessage(`决定回调：${decision}（演示），未修改辩题`)}/><VerdictDocument verdict={{...demoVerdict,summary:demoVerdict.summary+'\n'+longDialogue}}/></div>
        <h3>特殊演出</h3><p>沿用 GameEffectOverlay 与现有队列；不在 Gallery 重建播放系统。</p><div className={styles.row}><Link href="/dev/effects">进入特殊演出测试</Link><Link href="/dev/scenes">在真实场景组合中播放</Link></div>
        <p className={styles.hint}>证据卡纸面素材：{assetIndex['evidence-paper'].src}。公共卡片使用可伸缩 CSS 边框与动态文字，未将完整 UI 图片铺成可点击页面。</p>
      </section>
    </div>
  </DevLayout>
}
