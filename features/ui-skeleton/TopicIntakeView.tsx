import { useState } from 'react';
import { PreviewTag, Scene, type ViewProps } from './components';
import type { IntakeStatus } from './state';
import styles from './ui-skeleton.module.css';

const outcomes: { id: IntakeStatus; label: string }[] = [
  { id: 'ready', label: '可以开庭' }, { id: 'needs_clarification', label: '需要澄清' },
  { id: 'insufficient_material', label: '暂缺材料' }, { id: 'not_suitable', label: '尚未形成争议' },
  { id: 'service_error', label: '服务暂不可用' },
];
export default function TopicIntakeView({ state, dispatch }: ViewProps) {
  const [outcome, setOutcome] = useState<IntakeStatus>('ready');
  const intake = state.intake;
  const field = (name: 'topic' | 'personalSituation' | 'clarification' | 'positionA' | 'positionB' | 'reasonA' | 'reasonB', value: string) => dispatch({ type: 'intake-field', name, value });
  return <div className={styles.intakeScreen}>
    <Scene name="titleBackdrop" />
    <section className={styles.intakeDesk} aria-label="自主议题受理">
      <header className={styles.paperTop}><span>INTAKE / 议题受理所</span><button className={styles.textButton} onClick={() => dispatch({ type: 'navigate', screen: 'entrance' })}>← 返回入口</button></header>
      <div className={styles.intakeLayout}>
        <div className={styles.intakeForm}>
          <p className={styles.eyebrow}>不是从答案开始</p><h1>把你的疑问，<br />放到庭上。</h1>
          <p>公共争议，或只与你有关的选择。先说说你想弄清什么。</p>
          <label className={styles.fieldLabel} htmlFor="topic-input">你想讨论的议题</label>
          <textarea id="topic-input" rows={3} value={intake.topic} onChange={event => field('topic', event.target.value)} placeholder="例如：小团队应该实行每周四天工作制吗？" />
          <label className={styles.fieldLabel} htmlFor="personal-input">补充我的情况 <small>选填</small></label>
          <textarea id="personal-input" rows={3} value={intake.personalSituation} onChange={event => field('personalSituation', event.target.value)} placeholder="你的背景、目标、正在比较的选择，或现实中的限制。不填写也可以讨论。" />
          <small className={styles.intakeHint}>正式接入后，这些情况将影响双方理由、检索方向与结案总结。</small>
          {(intake.status === 'needs_clarification' || intake.clarification) && <div className={styles.clarificationBox}><label className={styles.fieldLabel} htmlFor="topic-clarify">补充题意</label><p>你具体在比较哪些选择？最希望解决哪一个分歧？</p><textarea id="topic-clarify" rows={2} value={intake.clarification} onChange={event => field('clarification', event.target.value)} placeholder="补充影响讨论的条件，也可回到上方修改原题。" /></div>}
          <div className={styles.previewControls}><PreviewTag>本地流程预览 · 未接AI／知乎</PreviewTag><p>选择要体验的结果；这不是系统对你议题的判断。</p><label htmlFor="intake-outcome">预览哪种分析结果？</label><select id="intake-outcome" value={outcome} onChange={event => setOutcome(event.target.value as IntakeStatus)}>{outcomes.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select><button className={styles.primary} disabled={!intake.topic.trim()} onClick={() => dispatch({ type: 'preview-intake', status: outcome })}>预览所选结果 →</button></div>
        </div>
        <div className={styles.intakeReport} aria-live="polite">
          <div className={styles.intakeSteps}><span>01 提出问题</span><i>→</i><span>02 检索与分析</span><i>→</i><span>03 确认开庭</span></div>
          {!intake.status ? <div className={styles.intakeWaiting}><span>？</span><h2>每个好问题，<br />都有展开的可能。</h2><p>正式流程会检索知乎，结合你的情况归纳两方观点；能澄清的先澄清，尽量让讨论发生。</p><div className={styles.documentLines} aria-hidden="true"><i /><i /><i /></div><small>这里预留分析报告与来源材料的位置。</small></div> : intake.status === 'ready' ? <>
            <PreviewTag>可开庭状态预览 · 非AI结论</PreviewTag><h2>先确认，我们在讨论什么。</h2><blockquote>{intake.topic}</blockquote>
            {intake.personalSituation && <div className={styles.personalNote}><small>你的个人情况 · 原始描述</small><p>{intake.personalSituation}</p></div>}
            <p className={styles.intakeHint}>以下是可编辑的观点结构占位，尚未由AI归纳。你可以把它们改成两种具体选择，再体验开庭。</p>
            <div className={styles.intakePositions}>{(['A', 'B'] as const).map(letter => <section key={letter}><span>立场 {letter}</span><label className={styles.fieldLabel} htmlFor={`position-${letter}`}>观点名称</label><input id={`position-${letter}`} value={letter === 'A' ? intake.positionA : intake.positionB} onChange={event => field(letter === 'A' ? 'positionA' : 'positionB', event.target.value)} /><label className={styles.fieldLabel} htmlFor={`reason-${letter}`}>理由与成立条件</label><textarea id={`reason-${letter}`} rows={3} value={letter === 'A' ? intake.reasonA : intake.reasonB} onChange={event => field(letter === 'A' ? 'reasonA' : 'reasonB', event.target.value)} /></section>)}</div>
            <p className={styles.intakeHint}>来源材料区域待真实检索接入；本次只带入明确标记的卡片结构。</p>
            {state.hasSession && <p className={styles.draftNotice}>确认后将替换本地当前场次。可先返回入口，继续原来的探索。</p>}
            <button className={styles.primary} disabled={!intake.positionA.trim() || !intake.positionB.trim()} onClick={() => dispatch({ type: 'confirm-intake', at: new Date().toISOString() })}>确认题意与观点，准备开庭 →</button>
          </> : <div className={styles.intakeOutcome}><PreviewTag>你选择的流程预览</PreviewTag><span className={styles.outcomeSeal}>{intake.status === 'needs_clarification' ? '澄清' : intake.status === 'service_error' ? '待重试' : '待完善'}</span>
            <h2>{intake.status === 'needs_clarification' ? '再补充一点，就更清楚。' : intake.status === 'service_error' ? '分析暂未完成。' : '这次，暂不能开庭。'}</h2>
            <p>{intake.status === 'needs_clarification' ? '先明确你正在比较的选项、讨论范围或关键条件。个人情况可以不填。' : intake.status === 'insufficient_material' ? '这是“材料不足”的展示状态。正式结果会说明缺少哪些材料，并允许补充检索或缩小范围。' : intake.status === 'not_suitable' ? '这是“尚未形成可讨论争议”的展示状态。正式结果会解释具体原因，并建议贴近原意的讨论方向。' : '这是服务故障的展示状态，不能据此判断你的议题不适合讨论。你的输入已保留。'}</p>
            <p className={styles.intakeHint}>这不是对当前输入作出的真实判断。你可以修改输入，或切换上方预览结果继续试玩。</p><button className={styles.secondary} onClick={() => document.getElementById(intake.status === 'needs_clarification' ? 'topic-clarify' : 'topic-input')?.focus()}>返回补充或修改题意 ↑</button>
          </div>}
        </div>
      </div>
    </section>
  </div>;
}
