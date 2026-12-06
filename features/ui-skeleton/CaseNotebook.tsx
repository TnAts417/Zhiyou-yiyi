import { useEffect, useId, useRef, useState } from 'react';
import type { SkeletonState } from './state';
import { skeletonAssets } from './assets';
import { ArchiveIcon } from './archive-ui';
import paper from './notebook.module.css';

/** Reading surface only: all case information continues to come from the official session projection. */
export default function CaseNotebook({ state, courtStatus, nextStep, latestChange, onClose, onExpand }: {
  state: SkeletonState; courtStatus: string; nextStep: string; latestChange: string; onClose: () => void; onExpand: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const [closing, setClosing] = useState(false);
  const titleId = useId(), edgeId = `paper-edge-${useId().replace(/[^a-z0-9_-]/gi,'')}`;
  const current = state.activeCase;
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { window.clearTimeout(closeTimer.current); element?.close(); };
  }, []);
  function requestClose() {
    if (closing) return;
    setClosing(true);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onClose(); return; }
    closeTimer.current = window.setTimeout(onClose, 200);
  }
  return <dialog ref={dialog} className={paper.paperDialog} data-paper-notebook data-closing={closing}
    aria-labelledby={titleId} onCancel={event => { event.preventDefault(); requestClose(); }}>
    <svg width="0" height="0" className={paper.filterDefinition} aria-hidden="true"><defs><filter id={edgeId} colorInterpolationFilters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="1.067" intercept="-.067"/></feComponentTransfer></filter></defs></svg>
    <div className={paper.paperArt} data-notebook-paper style={{ backgroundImage: `url("${skeletonAssets.notebookPaper.src}")`, borderImageSource: `url("${skeletonAssets.notebookPaper.src}")`, filter: `url(#${edgeId})` }} aria-hidden="true"/>
    <header className={paper.paperHeader}>
      <div><h2 id={titleId}>本案手记</h2><p>案卷 {current.number} <span aria-hidden="true">／</span> {current.title}</p></div>
      <span className={paper.stage}>{courtStatus}{state.courtHasOpened && <small>第 {state.round} 轮庭审</small>}</span>
    </header>
    <button className={paper.closePaper} type="button" onClick={requestClose} aria-label="关闭本案手记"><span aria-hidden="true">×</span></button>
    <div className={paper.paperBody} data-notebook-body tabIndex={0} aria-label="手记正文">
      <section className={paper.coreQuestion} aria-labelledby={`${titleId}-question`}><h3 id={`${titleId}-question`}>当前辩题</h3><p>{state.deepenedQuestion ?? current.question}</p></section>
      <div className={paper.readingColumns}>
        <div className={paper.inquiry}>
          <section><h3>争议焦点</h3><p>{state.courtHasOpened ? state.target.text : '首次开庭后形成争议焦点。'}</p></section>
          <section className={state.pendingQuestion ? paper.pending : undefined}><h3>待证问题</h3><p>{state.pendingQuestion || '暂无待证问题。'}</p></section>
          <section className={paper.nextStep}><h3>下一步建议</h3><p>{nextStep}</p></section>
          <details className={paper.caseBackground}><summary>案件概要</summary><p>{current.background}</p></details>
        </div>
        <aside className={paper.progress} aria-label="案件进度记录"><h3>进度记录</h3><dl>
          <dt>已收录证物</dt><dd><strong>{state.collectedIds.length}</strong> 件{!state.collectedIds.length && ' · 调查后可主动收录'}</dd>
          <dt>未提交草稿</dt><dd>{state.draft.trim() ? `「${state.action}」${state.draft}` : '暂无未提交草稿。'}</dd>
          <dt>最近认知变化</dt><dd>{latestChange}</dd>
        </dl></aside>
      </div>
    </div>
    <footer className={paper.paperFooter}><button type="button" onClick={onExpand}><ArchiveIcon name="folder"/><span>展开本案卷宗与案前参考</span></button></footer>
  </dialog>;
}
