export function Scene({ emotion }: { emotion: string }) {
  const mood = ({ neutral:"聆听", confident:"陈述", surprised:"异议", thoughtful:"思索" } as Record<string,string>)[emotion] || "聆听";
  return <div className="court-art" data-emotion={emotion} role="img" aria-label={`庭审现场，对手律师闻砚正在${mood}`}>
    <div className="bench-panels" aria-hidden="true"/>
    <div className="court-halo" aria-hidden="true"/>
    <div className="scene-figure" aria-hidden="true"/>
    <span className="scene-caption"><span/>庭审现场</span>
    <div className="lawyer-name"><small>对手律师</small><strong>闻砚</strong><span>{mood}</span></div>
  </div>;
}
export default Scene;
