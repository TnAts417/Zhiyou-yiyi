import type { Card } from "../types";
import { locations, type Depth, type Place } from "./locations";
import { modelJson, modelMode } from "./ai";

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

export class ZhihuSearchError extends Error {
  status: number;
  constructor(message: string, status = 502) { super(message); this.status = status; }
}

const searchEndpoint = "https://developer.zhihu.com/api/v1/content/zhihu_search";

function materialType(summary: string) {
  if (/反例|相反的例子|反面案例/.test(summary)) return "反例线索";
  if (/我认为|我觉得|在我看来|建议|应该|值得/.test(summary)) return "观点";
  if (/(我|本人|亲身).{0,18}(读研|上班|工作|入职|毕业|导师|课题)/.test(summary)) return "个人经验";
  if (/(研究|调查|统计).{0,24}(样本|数据|方法|结果)|(?:样本|数据).{0,24}(研究|调查|统计)/.test(summary)) return "研究线索";
  if (/\d+(?:\.\d+)?\s*(?:%|％|人|万元|元)/.test(summary)) return "事实主张";
  return "待核对";
}

function relationHint(card: Card, argument: string) {
  const topics = ["读研", "研究生", "导师", "指导", "工作", "就业", "成本", "收入", "项目", "学历", "科研", "培养", "机会", "职业", "反馈"];
  const content = card.title + " " + card.summary;
  const shared = topics.filter(topic => argument.includes(topic) && content.includes(topic)).slice(0, 2);
  return shared.length
    ? `摘要与目标论点都涉及「${shared.join("、")}」；具体支持、质疑或限定哪部分，仍需核对原文。`
    : "摘要与目标论点的关系尚不明确；请阅读原文后判断是否适用。";
}

const zhihuProvider: SearchProvider = {
  async search(query) {
    const secret = process.env.ZHIHU_ACCESS_SECRET?.trim();
    if (!secret) throw new ZhihuSearchError("未配置知乎 Access Secret。", 503);
    const url = new URL(searchEndpoint);
    url.searchParams.set("Query", query.slice(0, 160));
    url.searchParams.set("Count", "10");
    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${secret}`,
          "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      });
    } catch {
      throw new ZhihuSearchError("知乎搜索暂时无法连接，请稍后重试。");
    }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new ZhihuSearchError("知乎搜索鉴权失败，请检查 Access Secret。");
      if (response.status === 429) throw new ZhihuSearchError("知乎搜索请求过于频繁，请稍后重试。", 429);
      throw new ZhihuSearchError(`知乎搜索返回 HTTP ${response.status}，请稍后重试。`);
    }
    const body: unknown = await response.json().catch(() => null);
    if (!body || typeof body !== "object" || !("Code" in body)) throw new ZhihuSearchError("知乎搜索返回了无法识别的数据。");
    const envelope = body as {Code: unknown; Data?: {Items?: unknown}};
    if (envelope.Code !== 0) {
      if (envelope.Code === 20001) throw new ZhihuSearchError("知乎搜索鉴权失败，请检查 Access Secret。");
      if (envelope.Code === 30001) throw new ZhihuSearchError("知乎搜索额度或频率已达上限，请稍后重试。", 429);
      if (envelope.Code === 30002) throw new ZhihuSearchError("知乎搜索配额已用完（30002）。请到知乎开放平台查看用量及接口权限，额度恢复后再试。", 429);
      throw new ZhihuSearchError(`知乎搜索失败（错误码 ${String(envelope.Code)}）。`);
    }
    if (!Array.isArray(envelope.Data?.Items)) throw new ZhihuSearchError("知乎搜索结果缺少列表数据。");
    const cards: Card[] = [];
    const seen = new Set<string>();
    for (const raw of envelope.Data.Items) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      if (!["Title", "ContentType", "ContentID", "ContentText", "Url"].every(key => typeof item[key] === "string")) continue;
      if (!String(item.Title).trim() || !String(item.ContentID).trim() || !String(item.ContentText).trim()) continue;
      const link = String(item.Url);
      let parsed: URL;
      try { parsed = new URL(link); } catch { continue; }
      if (parsed.protocol !== "https:" || !(parsed.hostname === "zhihu.com" || parsed.hostname.endsWith(".zhihu.com"))) continue;
      const id = `zhihu-${item.ContentType}-${item.ContentID}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const summary = String(item.ContentText).replace(/\s+/g, " ").trim().slice(0, 280);
      const sourceType = ({Article:"文章", Answer:"回答", Question:"问题"} as Record<string,string>)[String(item.ContentType)] || String(item.ContentType);
      const editTime = Number(item.EditTime);
      const updatedAt = Number.isFinite(editTime) && editTime > 0 && editTime < 253402300800
        ? new Date(editTime * 1000).toISOString().slice(0,10) : undefined;
      cards.push({
        id, title: String(item.Title).trim(), summary,
        type: sourceType, sourceType, materialType: materialType(summary), argumentRole:"待判断",
        readScope:"仅搜索摘要", updatedAt,
        source: "zhihu", relevance: "请结合当前争议判断这条材料的用途。",
        url: link, author: typeof item.AuthorName === "string" ? item.AuthorName : undefined,
      });
      if (cards.length === 4) break;
    }
    return cards;
  },
};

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

function claimKeywords(argument: string) {
  const terms: string[] = [];
  if (/本科(?:生)?毕业/.test(argument)) terms.push("本科毕业");
  if (/直接(?:工作|就业)/.test(argument)) terms.push("直接工作");
  if (/系统(?:的)?分析能力/.test(argument)) terms.push("系统分析能力");
  else if (/分析能力/.test(argument)) terms.push("分析能力");
  if (!terms.includes("直接工作") && /工作|就业/.test(argument)) terms.push("工作");
  if (/读研|研究生/.test(argument)) terms.push("读研");
  if (/导师|指导/.test(argument)) terms.push("导师指导");
  if (/机会成本/.test(argument)) terms.push("机会成本");
  if (/专业训练|研究训练/.test(argument)) terms.push("专业训练");
  return terms.length >= 2 ? terms.slice(0, 4).join(" ")
    : argument.replace(/[，。！？；、]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
}

function searchQuery(argument: string, goal: string, strategy: string) {
  const focusedGoal = goal.replace(/[，。！？；、]/g, " ").replace(/\s+/g, " ").trim().slice(0, 48);
  return [claimKeywords(argument), focusedGoal, strategy].filter(Boolean).join(" ").slice(0, 160);
}

export async function investigate(input: InvestigationRequest, provider = demoProvider) {
  const text = input.argument + " " + input.context;
  const matches = (words: RegExp) => words.test(text);
  const chosen: Place = input.depth !== "quick" ? input.place
    : matches(/失效|反例|必然|局限/) ? "counterexample"
    : matches(/岗位|经历|指导|反馈/) ? "witness"
    : matches(/标准|机会成本|目标/) ? "forum" : "archive";
  const location = locations.find(item => item.id === chosen)!;
  let goal = input.keywords.trim();
  if (modelMode() === "真实模型" && input.depth !== "deep" && !goal) {
    const proposed = await modelJson(
      "你是调查助手，根据当前论点、实际发言和地点策略，提出一组简明中文调查关键词。只输出 JSON：{\"query\":\"检索词\"}。",
      { topic:input.topic, argument:input.argument, recent:input.context, strategy:location.strategy }
    );
    if (!proposed || typeof proposed !== "object" || !("query" in proposed) || typeof proposed.query !== "string" || !proposed.query.trim()) {
      throw new Error("模型未返回可用检索词，请重试或使用深度调查。");
    }
    goal = proposed.query.trim();
  }
  const query = input.depth === "deep" ? input.keywords.trim().slice(0,160) : searchQuery(input.argument, goal, location.strategy);
  const activeProvider = provider === demoProvider && process.env.ZHIHU_ACCESS_SECRET?.trim() ? zhihuProvider : provider;
  const mode = activeProvider === demoProvider ? "demo" : "zhihu";
  const found = await activeProvider.search(query, chosen, input.depth === "deep");
  const cards = found.map(card => card.source === "zhihu" ? {...card, relevance:relationHint(card, input.argument)} : card);
  return {mode, place:chosen, query, cards};
}
