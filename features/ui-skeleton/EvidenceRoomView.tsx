import {useLive} from './live-context';
import {resolveCard} from './live-evidence';
import EvidenceSource from './EvidenceSource';
import { AssetSlot, PreviewTag, Scene, type ViewProps } from './components';
import { evidenceAssets } from './assets';
import { getSearchGuide, places } from './fixtures';
import type { RoomTab } from './state';
import styles from './ui-skeleton.module.css';

const tabNames: { id: RoomTab; label: string; note: string }[] = [
  { id: 'selected', label: '本次选证', note: '待提交的行动附件' },
  { id: 'collected', label: '已收集证物', note: '主动收入卷宗的材料' },
  { id: 'history', label: '搜索记录', note: '每一次调查留下的线索' },
];
export default function EvidenceRoomView({ state, dispatch }: ViewProps) {
  const live=useLive();
  const guide=getSearchGuide(state,{target:state.target.text});
  const history = state.searchHistory;
  const { recordId, cardId } = state.room;
  const canAttach = !state.closed && state.roomMode === 'select';
  const tab = state.room.tab;
  const record = history.find(item => item.id === recordId) ?? history.at(-1);
  const ids = tab === 'selected' ? state.selectedEvidenceId ? [state.selectedEvidenceId] : [] : tab === 'collected' ? state.collectedIds : record?.evidenceIds ?? [];
  const cards = state.evidenceCards.filter(card => ids.includes(card.id));
  const card = cards.find(item => item.id === cardId) ?? cards[0];
  const snapshot=card&&resolveCard(card.id,live.game?.cards??live.preCards,live.history);
  const used=(live.game?.lines??[]).filter(line=>snapshot&&line.evidence?.cards.some(c=>c.id===snapshot.id&&(c.receipt??c.summary)===(snapshot.receipt??snapshot.summary)));
  const legacyUse=Boolean(snapshot && live.game?.lines.some(l=>!l.evidence&&l.cardIds?.includes(snapshot.id)));
  const collected = card ? state.collectedIds.includes(card.id) : false;
  const selected = card?.id === (canAttach ? state.roomCandidateId : state.selectedEvidenceId);
  return <div className={styles.roomScreen}>
    <Scene name="evidenceRoom" />
    <div className={styles.roomCabinets} aria-hidden="true"><span>01</span><span>02</span><span>03</span></div>
    <section className={styles.roomDesk} aria-label="证物管理室">
      <header className={styles.roomHeader}><div><small>EVIDENCE ROOM / 本场卷宗</small><h1>证物管理室</h1><p>{state.deepenedQuestion ?? state.activeCase.question}</p></div><button className={styles.primary} onClick={() => dispatch({ type: 'close-room' })}>{canAttach ? '取消选证，返回草稿' : '← 返回来处'}</button></header>
      <nav className={styles.roomTabs} aria-label="证物管理区域">{tabNames.map(item => <button key={item.id} aria-pressed={tab === item.id} onClick={() => { dispatch({ type: 'room-tab', tab: item.id }); dispatch({ type: 'room-read', cardId: null }); }}><strong>{item.label}<b>{item.id === 'selected' ? state.selectedEvidenceId ? '01' : '00' : String(item.id === 'collected' ? state.collectedIds.length : history.length).padStart(2, '0')}</b></strong><small>{item.note}</small></button>)}</nav>
      <div className={styles.roomBody}>
        {tab === 'history' && <aside className={styles.searchLedger} aria-label="先前搜索">{history.length ? [...history].reverse().map((item, i) => <button key={item.id} aria-pressed={item.id === record?.id} onClick={() => { dispatch({ type: 'room-read', recordId: item.id, cardId: null }); }}><small>记录 {history.length - i} · {places.find(place => place.id === item.place)?.title}</small><strong>{item.keywords || item.goal || '未填写关键词'}</strong><span>{item.outcome === 'success' ? `${item.evidenceIds.length} 张材料卡` : item.outcome === 'empty' ? '未找到材料' : '服务失败'}</span></button>) : <p>还没有搜索记录。每次调查后，这里都会留下可回看的记录。</p>}</aside>}
        <div className={styles.roomInventory}>
          {tab === 'selected' && <p className={styles.roomContext}>{state.composing ? `为本次${state.action}准备 · ${state.target.text}` : '当前没有待提交的行动。先在庭上选择回应、追问或异议，再决定是否附证。'}</p>}
          {tab === 'history' && record && <div className={styles.ledgerHeading}><small>搜索记录 · {record.at === 'now' ? '本次试玩' : new Date(record.at).toLocaleString('zh-CN', { hour12: false })}</small><p>{record.goal || '自由调查'}</p><span>{record.mode} · {record.topic}</span></div>}
          {cards.length ? <div className={styles.roomCardGrid}>{cards.map(item => <button key={item.id} aria-pressed={card?.id === item.id} onClick={() => dispatch({ type: 'room-read', cardId: item.id })}><AssetSlot name={evidenceAssets[item.id] ?? 'evidenceTime'} /><strong>{item.title}</strong><small>{state.selectedEvidenceId === item.id ? '本次已选 · 未提交' : state.collectedIds.includes(item.id) ? '已收集' : '未收录'}{state.messages.some(message => message.evidenceId === item.id) && ' · 历史已使用'}</small></button>)}</div> : <div className={styles.roomEmpty}><span>◇</span><h2>{tab === 'selected' ? '还没有选作附件的证物' : tab === 'collected' ? '证物柜暂时是空的' : record?.outcome === 'error' ? '这次搜索失败' : record?.outcome === 'empty' ? '这次搜索没有结果' : '先翻开一份搜索记录'}</h2><p>{tab === 'selected' ? '你可以从已收集证物中选择，也可以不附证直接陈述。' : tab === 'collected' ? '调查所得需要你主动收录。也可以从先前搜索中补充收录。' : '有搜索记录后，可以重新阅读未收录的材料。'}</p>{tab !== 'history' && <button className={styles.secondary} onClick={() => dispatch({ type: 'room-tab', tab: tab === 'selected' ? 'collected' : 'history' })}>{tab === 'selected' ? '看看已收集证物 →' : '翻阅搜索记录 →'}</button>}</div>}
        </div>
        {card && <article className={styles.roomDetail}><AssetSlot name="evidencePaper" className={styles.paperTexture} /><PreviewTag>{card.type}</PreviewTag><small>{card.type}</small><h2>{card.title}</h2><p>{card.summary}</p><h3>材料的边界</h3><p>{card.limit}</p><EvidenceSource id={card.id}/>
          <label className={styles.fieldLabel} htmlFor="evidence-note">证物笔记</label>
          <textarea id="evidence-note" rows={2} value={state.evidenceNotes[card.id] ?? ''} readOnly={state.closed} onChange={event => dispatch({ type: 'evidence-note', id: card.id, value: event.target.value })} placeholder="写下它能说明什么，以及适用范围。" />
          {!state.closed && snapshot?.lead&&<p>这条材料可继续阅读，待查证完成后再收录。</p>}
          {!state.closed && !snapshot?.lead && <div className={styles.roomCardActions}>{!collected ? <button className={styles.primary} onClick={() => dispatch({ type: 'collect', id: card.id })}>收录这件证物 ＋</button> : <><span role="status">已收集{selected ? ` · 已选为本次${state.action}附件` : ' · 尚未自动附证'}</span>{canAttach && <button className={styles.primary} disabled={selected} onClick={() => dispatch({ type: 'room-candidate', id: card.id })}>{selected ? '已设为候选' : `选作本次${state.action}附件 ＋`}</button>}{canAttach && selected && <button className={styles.textButton} onClick={() => dispatch({ type: 'room-candidate', id: null })}>清除候选</button>}{legacyUse?<small>早期举证仍引用这件证物</small>:<button className={styles.textButton} onClick={() => dispatch({ type: 'uncollect', id: card.id })}>取消收录（保留历史）</button>}</>}
          </div>}<h3>历史使用 · {used.length}</h3>{used.length ? used.map((message,index) => <div key={index} className={styles.roomUse}><small>{message.action} · 第 {message.round} 轮</small><p>{message.text}</p><small>目标：{message.evidence?.target.text}</small></div>) : <p className={styles.intakeHint}>尚未随行动提交。收录和选择均不代表已经举证。</p>}
        </article>}
      </div>
      <footer className={styles.roomFooter}>{canAttach && <button className={styles.secondary} onClick={()=>dispatch({type:'pause-to-investigate',goal:guide.goal,keywords:guide.keywords.join(' '),place:guide.place})}>去调查补充证物</button>}{canAttach && <button className={styles.primary} onClick={() => dispatch({type:'confirm-room'})}>确认选证，返回草稿</button>}<span>检索所得 → 主动收录 → 可选附证 → 随行动使用</span><small>本场本地保存</small></footer>
    </section>
  </div>;
}
