import type { Card } from "../types";
import { locations, type Depth, type Place } from "./locations";
import { modelJson, modelConfig, ModelError, modelSignal } from "./ai";

export interface InvestigationRequest {
  topic: string;
  argument: string;
  context: string;
  place: Place;
  depth: Depth;
  keywords: string;
}

export interface SearchProvider {
  search: (query: string, place: Place, precise: boolean) => Promise<Card[]>;
}

type Entry = [Place, string, string, string, string, string];
const entries: Entry[] = [
  ["archive","三年机会成本账本","研究线索","模拟比较表记录税后收入、学费与奖助、生活支出，以及可核对的培养项目。","用于梳理成本，未估计长期收入。","读研 工作 学费 收入 机会成本"],
  ["archive","如何比较两种培养机会","研究线索","模拟研究方案跟踪同专业毕业生，按起点、方向和实际任务分组，比较三年后的工作与能力。","这是一种研究设计，未提供调查结果。","研究生 就业 培养 对照"],
  ["witness","导师每两周问我一次为什么","个人经验","虚构访谈：研究生每两周讨论实验记录，修改方法后终于能解释为什么结果无法复现。","展示导师反馈可能提供的训练，无法推及所有课题组。","读研 经历 导师 指导 反馈 项目"],
  ["witness","入职一年，开始独立负责项目","个人经验","虚构访谈：毕业生在同事带领下从协作转向独立负责需求调研，借项目调整了职业方向。","说明有培养安排的岗位可能提供成长与试错。","工作 经历 项目 岗位 就业"],
  ["counterexample","有学历，少指导","反例","虚构对比：一位研究生长期重复录入数据，很少接受指导。同专业同学入职后得到持续项目反馈。","可限定“读研必然提供更多专业训练”的适用范围。","读研 导师 缺少指导 工作 项目 岗位 反例"],
  ["counterexample","先就业的门槛","反例","虚构案例：一名长期想做研究的毕业生先就职，后来发现目标研究岗位在招聘时要求相关研究经历。","只涉及这一类岗位，不能代表所有就业路径。","研究 职业目标 学历 门槛 工作 读研"],
  ["forum","先核对自己想去哪","观点","两位虚构同学比较收益：一位想确认自己是否喜欢研究，另一位需要尽快负担生活开支。","用于比较决策标准，不能证明某条路径更优。","读研 工作 价值 收入 职业目标"],
  ["forum","两份可以摊开核对的邀请","观点","假想咨询：列出导师反馈、项目责任、收入和退出选项，分别写下哪条未知信息可能改变选择。","提供在现实机会之间做比较的方法。","导师 培养 项目 工作 条件 机会成本"],
];

const cards = entries.map(([place,title,type,summary,relevance,tags], index) => ({
  place, tags, card: {id: "demo-" + (index + 1), title, type, summary, relevance, source:"demo"} as Card,
}));

function pairs(input: string) {
  const parts = input.toLowerCase().match(/[\p{Script=Han}]+|[a-z0-9]+/gu) || [];
  return [...new Set(parts.flatMap(part => /^[a-z0-9]+$/.test(part) || part.length === 1 ? [part] : Array.from({length:part.length - 1}, (_,i) => part.slice(i,i+2))))];
}

const demoProvider: SearchProvider = {
  async search(query, place, precise) {
    const tokens = pairs(query);
    const ranked = cards.map(entry => {
      const text = [entry.tags, entry.card.title, entry.card.summary, entry.card.relevance].join(" ").toLowerCase();
      const score = tokens.filter(token => text.includes(token)).length;
      return {card: entry.card, score, weight: score + (place === entry.place ? precise ? 1 : 100 : 0)};
    });
    return ranked.filter(item => precise ? item.score > 0 : item.weight >= 100)
      .sort((a,b) => b.weight - a.weight).slice(0,4).map(item => item.card);
  },
};

export async function investigate(input: InvestigationRequest, provider = demoProvider, signal=modelSignal()) {
  const text = input.argument + " " + input.context;
  const matches = (words: RegExp) => words.test(text);
  const chosen: Place = input.depth !== "quick" ? input.place
    : matches(/失效|反例|必然|局限/) ? "counterexample"
    : matches(/岗位|经历|指导|反馈/) ? "witness"
    : matches(/标准|机会成本|目标/) ? "forum" : "archive";
  const location = locations.find(item => item.id === chosen)!;
  let query = input.depth === "deep" ? input.keywords.trim() : [location.strategy, input.keywords.trim(), input.argument.slice(0,65)].filter(Boolean).join(" · ");
  if (modelConfig().mode !== "demo" && input.depth !== "deep") {
    const proposed = await modelJson(
      "你是调查助手，根据当前争议、实际发言和地点策略，提出一组简明中文资料检索关键词。考虑对立解释与适用边界。只输出 JSON：{\"query\":\"检索词\"}。",
      { topic:input.topic, argument:input.argument, recent:input.context, strategy:location.strategy },signal
    );
    if (!proposed || typeof proposed !== "object" || !("query" in proposed) || typeof proposed.query !== "string" || !proposed.query.trim()) {
      throw new ModelError('output');
    }
    query = proposed.query.trim().slice(0,160);
  }
  return {mode:"demo", place:chosen, query, cards:await provider.search(query, chosen, input.depth === "deep")};
}
