import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CardSources } from './EvidenceSource';
import { PreviewTag, Scene, type ViewProps } from './components';
import { skeletonAssets } from './assets';
import { ArchiveIcon } from './archive-ui';
import { useLive } from './live-context';
import { useCourtRequest } from './live-court-request';
import { decide, finishOpening } from '../../lib/game';
import type { Side } from '../../lib/case';
import { buildVerdictModel } from './verdict-model';
import styles from './ui-skeleton.module.css';
import v from './verdict.module.css';

const decisions = { accept: '接受深化问题', keep: '保留原辩题', defer: '暂时搁置' };
export function DeepeningView({ state, dispatch }: ViewProps) {
  const { game, setGame, go } = useLive();
  const [side, setSide] = useState<Side>(game?.side ?? '正方');
  const { run, busy, error } = useCourtRequest();
  function choose(label: string) {
    if (!game?.pending || busy) return;
    const next = decide(game, game.pending, label, side); setGame(next);
    if (next.opening) { void run<{ text: string; mode?: string }>('debate', { game: next, opening: true }, r => { setGame(finishOpening(next, r.text, r.mode)); go('court'); }); }
    else go('court');
  }
  const casePreview = state.activeCase;
  const proposal = state.pendingDeepening;
  return <div className={styles.reframeScreen}><Scene name="courtroom" />
    <div className={styles.reframeTitle}><small>A DEEPER QUESTION / 深化问题</small><h1>重新<span>提问</span></h1></div>
    <section className={styles.reframeCard} aria-label="深化问题选择">
      {proposal ? <><PreviewTag>本场交锋中的建议 · 等待你的决定</PreviewTag><p className={styles.oldQuestion}>原辩题 · {game?.topic ?? casePreview.question}</p><span className={styles.reframeArrow} aria-hidden="true">↓</span><h2>{proposal.question}</h2><p>{proposal.reason}</p><div className={styles.deepeningBasis}><small>这次建议的依据{proposal.cardId ? ' · 已提交证物' : ''}</small><p>{proposal.basis}</p><blockquote>{proposal.sourceText ?? state.messages.find(item => item.id === proposal.messageId)?.text}</blockquote></div>
        <fieldset className={styles.reframeOptions}><legend>如果接受，你想从哪里继续？</legend>{(['正方', '反方'] as const).map(item => <label key={item}><input type="radio" name="ui-deepening-side" checked={side === item} onChange={() => setSide(item)} />{item}</label>)}</fieldset>
        {state.draft.trim() && <p className={styles.draftNotice}>原题还有未提交草稿。先回庭上处理，再决定是否接受新问题。</p>}
        <button className={styles.primary} disabled={Boolean(state.draft.trim())} onClick={() => choose('接受深化问题')}>接受深化问题，继续探索 →</button><div className={styles.reframeOther}><button className={styles.textButton} onClick={() => choose('保留原辩题')}>保留原辩题</button><button className={styles.textButton} onClick={() => choose('暂时搁置')}>暂时搁置这个新问题</button></div><button className={styles.textButton} onClick={() => dispatch({ type: 'navigate', screen: 'court' })}>先回到庭上 →</button>
      </> : <div className={styles.deepeningEmpty}><PreviewTag>当前没有待决定的建议</PreviewTag><h2>{state.deepenedQuestion ? '我们已经在新问题中探索。' : '先让讨论继续发生。'}</h2><p>{state.deepenedQuestion ?? '逆转不等于改题。只有出现值得重新界定的问题，才会来到这里。'}</p><p className={styles.microcopy}>{busy ? '正在准备新题开场…' : error}</p><button className={styles.primary} onClick={() => dispatch({ type: 'navigate', screen: 'court' })}>回到庭审 →</button></div>}
      <button className={styles.textButton} onClick={() => dispatch({ type: 'navigate', screen: 'hub' })}>← 返回大厅</button>
    </section>
  </div>;
}

const claimStatus = { revise: '观点修正', withdraw: '观点撤回', defer: '观点暂时搁置' };
const chapters = [
  { num: '01', title: '议题与立场' },
  { num: '02', title: '认知发现' },
  { num: '03', title: '探索归档' },
] as const;

export function VerdictView({ state, dispatch }: ViewProps) {
  const { game } = useLive();
  const model = buildVerdictModel(state, game);
  const [page, setPage] = useState(0);
  const [selectedBadge, setSelectedBadge] = useState<string | null>(null);
  const [ceremony, setCeremony] = useState<'playing' | 'done'>(() => {
    if (typeof window === 'undefined' || !game?.verdict) return 'done';
    try {
      if (sessionStorage.getItem('zhiyou-verdict-ceremony') === '1' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return 'playing';
      }
    } catch {
      return 'done';
    }
    return 'done';
  });
  const [animateBadges, setAnimateBadges] = useState(false);
  const badgesAnimatedRef = useRef(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  function finishCeremony() {
    try { sessionStorage.removeItem('zhiyou-verdict-ceremony'); } catch {}
    setCeremony('done');
  }

  // Trigger formal closing ceremony ONLY once right after a real successful /api/verdict (StrictMode-safe)
  useEffect(() => {
    if (ceremony !== 'playing') return;
    const timer = window.setTimeout(finishCeremony, 1850);
    return () => window.clearTimeout(timer);
  }, [ceremony]);

  // Allow Esc or Space to skip closing ceremony immediately
  useEffect(() => {
    if (ceremony !== 'playing') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === ' ') {
        event.preventDefault();
        finishCeremony();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ceremony]);

  function selectPage(next: number) {
    const clamped = Math.max(0, Math.min(2, next));
    if (clamped === 2 && model.earnedCount > 0 && !badgesAnimatedRef.current) {
      badgesAnimatedRef.current = true;
      setAnimateBadges(true);
    } else if (clamped !== 2) {
      setAnimateBadges(false);
    }
    setPage(clamped);
    bodyRef.current?.scrollTo({ top: 0 });
  }

  const returnToHub = () => dispatch({ type: 'navigate', screen: 'hub' });
  const hasRightFindings = model.disagreements.length > 0 || model.openQuestionItems.length > 0;
  const activeBadgeEntry =
    model.achievements.find(item => item.earned && item.title === selectedBadge) ??
    model.achievements.find(item => item.earned) ??
    null;

  return (
    <section
      className={v.screen}
      aria-label="认知判决书"
      data-verdict-stage
      data-ceremony={ceremony}
      data-conceded={model.conceded}
    >
      <div className={v.backdropShade} aria-hidden="true" />

      <article className={v.sheet} data-verdict-sheet>
        <img
          className={v.sheetBg}
          src={skeletonAssets.verdictPaper.src!}
          alt=""
          decoding="sync"
          draggable={false}
          aria-hidden="true"
        />

        <div className={v.safeArea} data-verdict-safe-area>
          <header className={v.header}>
            <h1 className={v.title}>认知判决书</h1>
            <div className={v.caseMetaRow}>
              <span>案卷 {model.caseNumber} · {model.caseTitle}</span>
              {model.conceded && <span className={v.concededPill}>主动认输归档</span>}
            </div>
            <div
              className={`${v.sealWrap} ${model.conceded ? v.sealConceded : ''}`}
              data-verdict-seal
              aria-hidden="true"
            >
              <img
                className={v.sealImage}
                src="/assets/achievements/探索归档.webp"
                alt=""
                width="94"
                height="94"
              />
              {model.conceded && <span className={v.sealCaption}>认输归档</span>}
            </div>
          </header>

          <nav
            className={v.indexNav}
            aria-label="判决书章节"
            onKeyDown={event => {
              if (event.key === 'ArrowRight') {
                event.preventDefault();
                selectPage((page + 1) % 3);
              } else if (event.key === 'ArrowLeft') {
                event.preventDefault();
                selectPage((page + 2) % 3);
              }
            }}
          >
            {chapters.map((chapter, i) => (
              <button
                key={chapter.num}
                type="button"
                className={v.indexTab}
                aria-current={page === i ? 'page' : undefined}
                onClick={() => selectPage(i)}
              >
                <span className={v.indexNum}>{chapter.num}</span>
                <span className={v.indexSep} aria-hidden="true">｜</span>
                <span>{chapter.title}</span>
                <i className={v.indexDiamond} aria-hidden="true" />
              </button>
            ))}
          </nav>

          <div ref={bodyRef} className={v.body} tabIndex={0} aria-label={`${chapters[page].title}正文`} data-verdict-body>
            {page === 0 && (
              <div key="chapter-0" className={v.chapterPane}>
                <section className={v.topicHero} aria-label="核心议题与立场">
                  <div className={v.topicMetaRow}>
                    {model.firstSide && (
                      <span className={v.stanceBadge} data-side={model.firstSide}>
                        开庭立场 · {model.firstSide}{model.chosenPosition ? `（${model.chosenPosition.label}）` : ''}
                      </span>
                    )}
                    {model.questionChanged && model.currentSide && model.currentSide !== model.firstSide && (
                      <span className={v.stanceBadge} data-side={model.currentSide}>
                        深化后立场 · {model.currentSide}
                      </span>
                    )}
                    <span className={v.topicStatusNote}>
                      {model.questionChanged ? '本场议题经深化调整' : '本场议题未发生变化'}
                    </span>
                  </div>

                  {model.questionChanged && (
                    <p className={v.originalQuestionLine}>原辩题：{model.originalQuestion}</p>
                  )}
                  <h2 className={v.coreQuestion}>{model.currentQuestion}</h2>

                  {model.summary && <p className={v.summaryLead}>{model.summary}</p>}

                  {model.personalSituation && (
                    <p className={v.personalNote}>
                      <strong>个人情境：</strong>
                      {model.personalSituation}
                    </p>
                  )}
                </section>

                <section aria-label="开庭前后想法对照">
                  <h2 className={v.sectionHeading}>想法对照</h2>
                  {!model.initialThought && !model.finalThought ? (
                    <p className={v.mergedEmptyNote}>开庭前与结案时均未另记个人想法。</p>
                  ) : (
                    <div className={v.thoughtsGrid}>
                      <div className={v.thoughtColumn}>
                        <h3>开庭前的想法</h3>
                        <p className={model.initialThought ? v.prose : v.mutedNote}>
                          {model.initialThought || '未记录'}
                        </p>
                      </div>
                      <div className={v.thoughtColumn}>
                        <h3>结案时的想法</h3>
                        <p className={model.finalThought ? v.prose : v.mutedNote}>
                          {model.finalThought || '未记录'}
                        </p>
                      </div>
                    </div>
                  )}
                </section>

                <section aria-label="案卷初始理由">
                  <h2 className={v.sectionHeading}>案卷初始理由</h2>
                  <div className={v.positionsGrid}>
                    {model.positions.map(position => (
                      <div key={position.id} className={v.positionColumn} data-side={position.id}>
                        <h3>{position.name} · {position.label}</h3>
                        <p className={v.prose}>{position.summary}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {page === 1 && (
              model.isSparseFindings ? (
                <div key="chapter-1-sparse" className={`${v.chapterPane} ${v.chapterPaneSparse}`}>
                  {model.earlyClose && (
                    <p className={v.earlyCloseBanner}>
                      未进入交叉质询 · 卷宗保留本场开庭陈述与开庭遗留追问，供后续继续探索。
                    </p>
                  )}

                  {model.openingStatement && (
                    <section className={v.findingBlock} aria-label="关键争议">
                      <h2 className={v.sectionHeading}>关键争议</h2>
                      <blockquote className={`${v.quoteExcerpt} ${v.quoteExcerptPrimary}`}>
                        <span className={v.inlineTag}>开庭陈述</span>
                        {model.openingStatement}
                      </blockquote>
                    </section>
                  )}

                  <div className={`${v.sparseBottomGrid} ${!hasRightFindings ? v.findingsGridSingle : ''}`}>
                    <section className={v.dossierCard} aria-label="形成的理解">
                      <h2 className={v.sectionHeading}>形成的理解</h2>
                      {model.commonGround.length > 0 && (
                        <div className={v.subGroup}>
                          <h3 className={v.subHeading}>已达成的共识</h3>
                          <ul className={v.bulletList}>
                            {model.commonGround.map(item => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {model.conditionalConclusions.length > 0 && (
                        <div className={v.subGroup}>
                          <h3 className={v.subHeading}>识别出的适用条件</h3>
                          <ul className={v.bulletList}>
                            {model.conditionalConclusions.map(item => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {model.commonGround.length === 0 && model.conditionalConclusions.length === 0 && !model.hasAnyClaimChanges && (
                        <p className={v.mutedNote}>本场尚未记录共同确认的前提或观点调整。</p>
                      )}
                    </section>

                    {hasRightFindings && (
                      <section className={`${v.dossierCard} ${v.dossierCardAccent}`} aria-label="分歧与待探索问题">
                        {model.disagreements.length > 0 && (
                          <div className={v.findingBlock}>
                            <h2 className={v.sectionHeading}>仍有分歧</h2>
                            <ul className={v.bulletList}>
                              {model.disagreements.map(item => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {model.disagreements.length > 0 && model.openQuestionItems.length > 0 && (
                          <div className={v.sectionRule} aria-hidden="true" />
                        )}
                        {model.openQuestionItems.length > 0 && (
                          <div className={v.findingBlock}>
                            <h2 className={v.sectionHeading}>仍值得探索的问题</h2>
                            <ul className={v.bulletList}>
                              {model.openQuestionItems.map(item => (
                                <li key={item.text}>
                                  {item.tag && <span className={v.inlineTag}>{item.tag}</span>}
                                  {item.text}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </section>
                    )}
                  </div>
                </div>
              ) : (
                <div key="chapter-1" className={v.chapterPane}>
                  <div className={`${v.findingsGrid} ${!hasRightFindings ? v.findingsGridSingle : ''}`}>
                    <div className={v.findingCol}>
                      <section className={v.findingBlock} aria-label="关键争议">
                        <h2 className={v.sectionHeading}>关键争议</h2>
                        {model.openingStatement && (
                          <blockquote className={v.quoteExcerpt}>
                            <span className={v.inlineTag}>开庭陈述</span>
                            {model.openingStatement}
                          </blockquote>
                        )}
                        {model.challengedTargets.length > 0 && (
                          <div className={v.subGroup}>
                            <h3 className={v.subHeading}>庭审质询焦点</h3>
                            <ul className={v.bulletList}>
                              {model.challengedTargets.map(text => (
                                <li key={text}>{text}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {model.followUpReplies.length > 0 && (
                          <div className={v.subGroup}>
                            <h3 className={v.subHeading}>交锋中的对席回应</h3>
                            <ul className={v.bulletList}>
                              {model.followUpReplies.map((reply, idx) => (
                                <li key={idx}>{reply}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </section>

                      <div className={v.sectionRule} aria-hidden="true" />

                      <section className={v.findingBlock} aria-label="形成的理解">
                        <h2 className={v.sectionHeading}>形成的理解</h2>
                        {model.commonGround.length > 0 && (
                          <div className={v.subGroup}>
                            <h3 className={v.subHeading}>已达成的共识</h3>
                            <ul className={v.bulletList}>
                              {model.commonGround.map(item => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {model.conditionalConclusions.length > 0 && (
                          <div className={v.subGroup}>
                            <h3 className={v.subHeading}>识别出的适用条件</h3>
                            <ul className={v.bulletList}>
                              {model.conditionalConclusions.map(item => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {model.reversals.length > 0 && (
                          <div className={v.subGroup}>
                            <h3 className={v.subHeading}>对手让步与逆转</h3>
                            <ul className={v.bulletList}>
                              {model.reversals.map(event => (
                                <li key={event.id}>{event.concession}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {model.hasAnyClaimChanges ? (
                          <div className={v.subGroup}>
                            <h3 className={v.subHeading}>观点调整记录</h3>
                            {model.opponentClaimChanges.map(claim => (
                              <div key={claim.id} className={v.changeItem}>
                                <strong>对席观点 · {claim.status}</strong>
                                <p className={v.prose}>{claim.text}</p>
                                {claim.reason && <p className={v.mutedNote}>原因：{claim.reason}</p>}
                              </div>
                            ))}
                            {model.playerClaimEdits.map((edit, idx) => (
                              <div key={idx} className={v.changeItem}>
                                <strong>我方{claimStatus[edit.kind]}</strong>
                                <p className={v.mutedNote}>原观点：{edit.before}</p>
                                {edit.after && <p className={v.prose}>调整后：{edit.after}</p>}
                                {edit.reason && <p className={v.mutedNote}>理由：{edit.reason}</p>}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className={v.mutedNote}>
                            {model.commonGround.length === 0 && model.conditionalConclusions.length === 0 && model.reversals.length === 0
                              ? '本场尚未记录共同确认的前提或观点调整。'
                              : '本场尚未记录观点调整。'}
                          </p>
                        )}
                      </section>
                    </div>

                    {hasRightFindings && (
                      <div className={`${v.findingCol} ${v.findingColRight}`}>
                        {model.disagreements.length > 0 && (
                          <section className={v.findingBlock} aria-label="仍然存在的分歧">
                            <h2 className={v.sectionHeading}>仍有分歧</h2>
                            <div className={v.panelTint}>
                              <ul className={v.bulletList}>
                                {model.disagreements.map(item => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                            </div>
                          </section>
                        )}

                        {model.disagreements.length > 0 && model.openQuestionItems.length > 0 && (
                          <div className={v.sectionRule} aria-hidden="true" />
                        )}

                        {model.openQuestionItems.length > 0 && (
                          <section className={v.findingBlock} aria-label="仍值得探索的问题">
                            <h2 className={v.sectionHeading}>仍值得探索的问题</h2>
                            <div className={v.panelTint}>
                              <ul className={v.bulletList}>
                                {model.openQuestionItems.map(item => (
                                  <li key={item.text}>
                                    {item.tag && <span className={v.inlineTag}>{item.tag}</span>}
                                    {item.text}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </section>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}

            {page === 2 && (
              <div key="chapter-2" className={v.chapterPane}>
                <section className={v.achievementSection} aria-label="探索成就">
                  <h2 className={v.sectionHeading}>探索成就</h2>
                  <div className={v.achievementRow}>
                    {model.achievements.map((item, idx) => {
                      const interactive = item.earned && Boolean(item.reason);
                      const isActive = interactive && activeBadgeEntry?.title === item.title;
                      const style = { '--badge-index': idx } as CSSProperties;
                      if (interactive) {
                        return (
                          <button
                            key={item.title}
                            type="button"
                            className={`${v.medallion} ${v.medallionInteractive}`}
                            data-earned="true"
                            data-animate-earned={animateBadges ? 'true' : undefined}
                            aria-pressed={isActive}
                            style={style}
                            onClick={() => setSelectedBadge(item.title)}
                          >
                            <img
                              className={v.medallionArt}
                              src={`/assets/achievements/${item.title}.webp`}
                              alt=""
                              width="128"
                              height="128"
                            />
                            <strong className={v.medallionTitle}>{item.title}</strong>
                            <span className={v.medallionDesc}>{item.description}</span>
                            <span className={v.medallionStatus}>本场已达成</span>
                          </button>
                        );
                      }
                      return (
                        <div
                          key={item.title}
                          className={v.medallion}
                          data-earned={item.earned ? 'true' : 'false'}
                          data-animate-earned={item.earned && animateBadges ? 'true' : undefined}
                          style={style}
                        >
                          <img
                            className={v.medallionArt}
                            src={`/assets/achievements/${item.title}.webp`}
                            alt=""
                            width="128"
                            height="128"
                          />
                          <strong className={v.medallionTitle}>{item.title}</strong>
                          <span className={v.medallionDesc}>{item.description}</span>
                          <span className={v.medallionStatus}>
                            {item.earned ? '本场已达成' : '本场未达成'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {activeBadgeEntry?.reason && (
                    <div className={v.medallionReason} role="status">
                      <strong>{activeBadgeEntry.title}达成依据：</strong>
                      {activeBadgeEntry.reason}
                    </div>
                  )}
                </section>

                <section aria-label="探索记录摘要">
                  <div className={v.summaryStrip}>
                    <span className={v.summaryStat}>
                      出示证物 <strong>{model.presentedEvidence.length}</strong>
                    </span>
                    <span className={v.summaryDivider} aria-hidden="true">｜</span>
                    <span className={v.summaryStat}>
                      玩家陈述 <strong>{model.messages.length}</strong>
                    </span>
                    <span className={v.summaryDivider} aria-hidden="true">｜</span>
                    <span className={v.summaryStat}>
                      认知逆转 <strong>{model.reversals.length}</strong>
                    </span>
                    <span className={v.summaryDivider} aria-hidden="true">｜</span>
                    <span className={v.summaryStat}>
                      深化问题 <strong>{model.deepeningCount}</strong>
                    </span>
                  </div>
                </section>

                <section className={v.recordsStack} aria-label="实际记录详情">
                  {model.totalRecords === 0 ? (
                    <p className={v.mutedNote}>本场尚未留下庭审陈述或随行动出示的证物记录。</p>
                  ) : (
                    <>
                      {model.presentedEvidence.length > 0 && (
                        <details className={v.recordGroup} open>
                          <summary>
                            <span className={v.summaryTitle}>
                              <i className={v.summaryChevron} aria-hidden="true">▸</i>
                              <span>随行动出示的证物</span>
                            </span>
                            <small>{model.presentedEvidence.length} 条记录</small>
                          </summary>
                          <div className={v.recordList}>
                            {model.presentedEvidence.map(entry => (
                              <article key={entry.lineIndex} className={v.recordEntry}>
                                <span className={v.recordEntryMeta}>
                                  {entry.topic} · 第 {entry.round} 轮 · {entry.action}
                                </span>
                                <p className={v.mutedNote}>当时的论点：{entry.targetText}</p>
                                <p className={v.prose}>举证说明：{entry.explanation}</p>
                                {entry.cards.map(card => (
                                  <div key={card.id} className={v.recordCardBlock}>
                                    <h4>{card.title}</h4>
                                    {entry.unverified ? (
                                      <span className={v.mutedNote}>历史来源未核验</span>
                                    ) : (
                                      <>
                                        <CardSources card={card} label="查看原文" />
                                        <p className={v.prose}>
                                          {card.investigation ? card.summary : card.excerpt ?? card.summary}
                                        </p>
                                      </>
                                    )}
                                  </div>
                                ))}
                              </article>
                            ))}
                          </div>
                        </details>
                      )}

                      {model.messages.length > 0 && (
                        <details className={v.recordGroup} open={model.presentedEvidence.length === 0}>
                          <summary>
                            <span className={v.summaryTitle}>
                              <i className={v.summaryChevron} aria-hidden="true">▸</i>
                              <span>玩家陈述记录</span>
                            </span>
                            <small>{model.messages.length} 次陈述</small>
                          </summary>
                          <div className={v.recordList}>
                            {model.messages.map(message => (
                              <article key={message.id} className={v.recordEntry}>
                                <span className={v.recordEntryMeta}>
                                  {message.action} · {message.deepened ? '深化后' : '原辩题'}
                                  {message.evidenceId ? ' · 随行动附证' : ''}
                                </span>
                                <p className={v.prose}>{message.text}</p>
                                <p className={v.mutedNote}>针对论点：{message.target.text}</p>
                              </article>
                            ))}
                          </div>
                        </details>
                      )}

                      {model.reversals.length > 0 && (
                        <details className={v.recordGroup} open>
                          <summary>
                            <span className={v.summaryTitle}>
                              <i className={v.summaryChevron} aria-hidden="true">▸</i>
                              <span>认知逆转记录</span>
                            </span>
                            <small>{model.reversals.length} 次突破</small>
                          </summary>
                          <div className={v.recordList}>
                            {model.reversals.map(event => (
                              <article key={event.id} className={v.recordEntry}>
                                <p className={v.mutedNote}>被击破的论点：{event.target.text}</p>
                                <p className={v.prose}>突破依据：{event.reason}</p>
                                <p className={v.prose}>对手让步：{event.concession}</p>
                              </article>
                            ))}
                          </div>
                        </details>
                      )}

                      {model.deepeningCount > 0 && (
                        <details className={v.recordGroup} open>
                          <summary>
                            <span className={v.summaryTitle}>
                              <i className={v.summaryChevron} aria-hidden="true">▸</i>
                              <span>深化问题记录</span>
                            </span>
                            <small>{model.deepeningCount} 条记录</small>
                          </summary>
                          <div className={v.recordList}>
                            {model.deepeningRecords.map((record, idx) => (
                              <article key={record.id} className={v.recordEntry}>
                                <span className={v.recordEntryMeta}>{decisions[record.decision]}</span>
                                <p className={v.mutedNote}>原题：{game?.history[idx]?.from ?? model.originalQuestion}</p>
                                <p className={v.prose}>新问题：{record.question}</p>
                                <p className={v.mutedNote}>依据：{record.basis}</p>
                              </article>
                            ))}
                            {model.pendingDeepening && (
                              <article className={v.recordEntry}>
                                <span className={v.recordEntryMeta}>尚待决定</span>
                                <p className={v.prose}>{model.pendingDeepening.question}</p>
                              </article>
                            )}
                          </div>
                        </details>
                      )}
                    </>
                  )}
                </section>
              </div>
            )}
          </div>

          <footer className={v.footer} data-verdict-footer>
            <div className={v.footerLeft}>
              {page === 0 ? (
                <button type="button" className={v.footerSecondary} onClick={returnToHub}>
                  <ArchiveIcon name="back" />
                  <span>返回大厅</span>
                </button>
              ) : (
                <button type="button" className={v.footerSecondary} onClick={() => selectPage(page - 1)}>
                  <ArchiveIcon name="back" />
                  <span>上一页</span>
                </button>
              )}
            </div>

            <div className={v.footerCenter}>
              <span className={v.pageNumber} aria-live="polite">
                0{page + 1} / 03
              </span>
              <span className={v.colophon}>{model.sourceColophon}</span>
            </div>

            <div className={v.footerRight}>
              {page < 2 ? (
                <button type="button" className={v.footerPrimary} onClick={() => selectPage(page + 1)}>
                  <span>下一页</span>
                  <span aria-hidden="true">→</span>
                </button>
              ) : (
                <button type="button" className={v.footerPrimary} onClick={returnToHub}>
                  <ArchiveIcon name="folder" />
                  <span>返回大厅</span>
                </button>
              )}
            </div>
          </footer>
        </div>
      </article>

      {ceremony === 'playing' && (
        <button
          type="button"
          className={v.skipCeremony}
          onClick={finishCeremony}
        >
          跳过演出
        </button>
      )}
    </section>
  );
}
