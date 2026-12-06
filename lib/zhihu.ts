import type { Card } from "../types";
import { locations, type Depth, type Place } from "./locations";
import { modelJson, modelConfig, modelSignal } from "./ai";
import { z } from "zod";
import { signSource } from './source-receipt';

export interface InvestigationRequest {
  topic: string;
  argument: string;
  context: string;
  place: Place;
  depth: Depth;
  keywords: string;
}

export interface SearchProvider {
  search: (query: string, place: Place, precise: boolean, signal?:AbortSignal, limit?:number) => Promise<Card[]>;
}

export class ZhihuSearchError extends Error {
  status: number;
  query?:string;
  place?:Place;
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

function shortSummary(excerpt: string) {
  const sentences = excerpt.match(/[^。！？!?]+[。！？!?]?/g)?.map(s => s.trim()).filter(Boolean) ?? [];
  let summary = "";
  for (const sentence of sentences.slice(0, 2)) {
    if ((summary + sentence).length > 80) break;
    summary += sentence;
  }
  const conditionAt = excerpt.search(/如果|只有|仅当|前提是|取决于/);
  if (summary && (conditionAt < 0 || conditionAt < summary.length))
    return /[。！？!?]$/.test(summary) ? summary : summary.slice(0, 79) + "。";
  const prefix = (conditionAt >= 0 ? excerpt.slice(conditionAt) : sentences[0] ?? excerpt).slice(0, 77);
  const breakAt = Math.max(prefix.lastIndexOf("，"), prefix.lastIndexOf("；"), prefix.lastIndexOf("："));
  return (breakAt >= 20 ? prefix.slice(0, breakAt) : prefix).trim().replace(/[，；：]$/, "") + "。";
}

function backgroundUse(card: Card, argument: string) {
  const content = card.title + " " + (card.excerpt ?? card.summary);
  if (/直接工作[^。！？]{0,25}(?:很难|难以|不能|无法)[^。！？]{0,15}分析能力/.test(argument)
      && /(?:岗位|工作|入职|项目)[^。！？]{0,45}(?:可以|能够|能在|学会|练习|培养)[^。！？]{0,25}(?:分析|数据|复盘)/.test(card.excerpt ?? card.summary))
    return "可限定当前论点中“直接工作难培养系统分析能力”的判断：文中岗位提供了分析练习。";
  if (/工作|就业|岗位/.test(argument) && /(工作|岗位|项目|入职)/.test(content) && /分析|复盘|研究|数据/.test(content))
    return "补充了工作场景中分析任务与训练条件的背景。";
  if (/机会成本|学费|收入|费用/.test(content)) return "补充了读研与就业的费用或收入比较背景。";
  if (/导师|指导|反馈/.test(content)) return "补充了导师指导与反馈安排的背景。";
  if (/工作|岗位|入职|项目/.test(content)) return "补充了工作岗位或项目中的学习经历背景。";
  if (/读研|研究生|科研/.test(content)) return "补充了研究生阶段学习与训练的背景。";
  return "摘要未显示与当前论点有关的具体依据，暂不能用于举证。";
}

function fallbackLimitation(card: Card) {
  if (card.materialType === "个人经验") return "这是作者的个人经历，不能直接推及所有人或岗位。";
  if (card.materialType === "观点") return "这是作者的判断，不能当作对照数据。";
  return null;
}

const evidenceDraft = z.object({cards:z.array(z.object({
  id:z.string(),summary:z.string().trim().min(1).max(80),
  courtUse:z.string().trim().min(1).max(140),limitation:z.string().trim().min(1).max(100).nullable(),
}))});

const evidencePrompt = `你是庭审证据卡整理员。输入只有知乎搜索摘录，不代表已阅读原文。逐条只依据对应摘录和标题整理，不补充外部事实，不改变作者原意。\n材料要点 summary：用一到两句概括作者实际说了什么，不超过80字；保留影响结论的条件、范围和前提。\n庭审用途 courtUse：用一句话指出材料可支持、挑战或限定当前论点的哪一部分；如果只能提供背景，具体写出补充了什么背景。不要把论点里的“能”改成“必然”。区分只谈简历写法的建议、作者实际承担的项目和有样本的数据。避免“两者都涉及……”等套话。\n使用限制 limitation：只有可能产生关键误读时才写一句，例如把个人经历推为普遍规律，或把观点当作对照数据；否则必须返回 null。不要把“请阅读原文”当作通用限制。\n只输出 JSON：{"cards":[{"id":"原样返回输入 id","summary":"...","courtUse":"...","limitation":null}]}。不要生成作者、链接或读取范围。`;

function sentenceCount(value: string) { return value.match(/[。！？!?]/g)?.length ?? 0; }

export async function prepareEvidenceCards(cards: Card[], argument: string, signal:AbortSignal) {
  const zhihuCards = cards.filter(card => card.source === "zhihu");
  let drafts = new Map<string, z.infer<typeof evidenceDraft>["cards"][number]>();
  const organize=zhihuCards.length>0&&modelConfig().mode==='ready';
  if (organize) {
    try {
      const result = evidenceDraft.safeParse(await modelJson(evidencePrompt, {
        argument, cards:zhihuCards.map(card => ({id:card.id,title:card.title,excerpt:card.excerpt ?? card.summary})),
      },signal));
      if (result.success) drafts = new Map(result.data.cards.map(item => [item.id, item]));
    } catch { /* 搜索结果仍可用摘录。 */ }
  }
  const prepared=cards.map(card => {
    if (card.source !== "zhihu") return card;
    const draft = drafts.get(card.id);
    const summary = draft && sentenceCount(draft.summary) <= 2 ? draft.summary : card.summary;
    const courtUse = draft && sentenceCount(draft.courtUse) <= 1 && !/都涉及|与当前论点相关|可供参考/.test(draft.courtUse)
      ? draft.courtUse : backgroundUse(card, argument);
    const limitation = draft && sentenceCount(draft.limitation ?? "") <= 1 && !/阅读原文|核对原文|仅供参考/.test(draft.limitation ?? "")
      ? draft.limitation : fallbackLimitation(card);
    return {...card,summary,courtUse,limitation,relevance:courtUse};
  });
  return {cards:prepared,organizationIncomplete:organize&&zhihuCards.some(card=>!drafts.has(card.id))};
}

const zhihuProvider: SearchProvider = {
  async search(query,_place,_precise,signal,limit=4) {
    const secret = process.env.ZHIHU_ACCESS_SECRET?.trim();
    if (!secret) throw new ZhihuSearchError("未配置知乎 Access Secret。", 503);
    const receiptSecret=process.env.SOURCE_RECEIPT_SECRET?.trim();
    if(!receiptSecret) throw new ZhihuSearchError('真实知乎搜索未配置证物来源回执。',503);
    const fetchedAt=new Date().toISOString();
    const deadline=AbortSignal.any([signal??modelSignal(),AbortSignal.timeout(15000)]);
    const url = new URL(searchEndpoint);
    url.searchParams.set("Query", query.slice(0, 160));
    url.searchParams.set("Count", "10");
    let response: Response;
    let body:unknown;
    try {
      response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${secret}`,
          "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
          "Content-Type": "application/json",
        },
        signal:deadline,
        cache: "no-store",
      });
      if(response.ok) body=await response.json().catch(()=>null);
      deadline.throwIfAborted();
    } catch {
      if(deadline.aborted) throw new ZhihuSearchError(deadline.reason?.name==='TimeoutError'?'知乎搜索超时，请稍后重试。':'调查已取消。',deadline.reason?.name==='TimeoutError'?504:499);
      throw new ZhihuSearchError("知乎搜索暂时无法连接，请稍后重试。");
    }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new ZhihuSearchError("知乎搜索鉴权失败，请检查 Access Secret。",502);
      if (response.status===408||response.status===504) throw new ZhihuSearchError('知乎搜索超时，请稍后重试。',504);
      if (response.status === 429) throw new ZhihuSearchError("知乎搜索请求过于频繁，请稍后重试。", 429);
      throw new ZhihuSearchError(`知乎搜索返回 HTTP ${response.status}，请稍后重试。`);
    }
    if (!body || typeof body !== "object" || !("Code" in body)) throw new ZhihuSearchError("知乎搜索返回了无法识别的数据。");
    const envelope = body as {Code: unknown; Data?: {Items?: unknown}};
    if (envelope.Code !== 0) {
      if (envelope.Code === 20001) throw new ZhihuSearchError("知乎搜索鉴权失败，请检查 Access Secret。",502);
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
;
      const excerpt = String(item.ContentText).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 1600);
      if (!excerpt) continue;
      seen.add(id);
      const summary = shortSummary(excerpt);
      const sourceType = ({Article:"文章", Answer:"回答", Question:"问题"} as Record<string,string>)[String(item.ContentType)] || String(item.ContentType);
      const editTime = Number(item.EditTime);
      const updatedAt = Number.isFinite(editTime) && editTime > 0 && editTime < 253402300800
        ? new Date(editTime * 1000).toISOString().slice(0,10) : undefined;
      cards.push(signSource({
        id, title: String(item.Title).trim(), summary,
        type: sourceType, sourceType, materialType: materialType(excerpt), argumentRole:"待判断",
        readScope:"仅搜索摘要", updatedAt,fetchedAt,
        source: "zhihu", relevance: "", excerpt,
        url: link, author: typeof item.AuthorName === "string" ? item.AuthorName : undefined,
      },receiptSecret));
      if (cards.length === limit) break;
    }
    return cards;
  },
};

export async function searchInvestigation(query:string,place:Place,signal:AbortSignal) {
  const provider=process.env.ZHIHU_ACCESS_SECRET?.trim()?zhihuProvider:demoProvider;
  return provider.search(query,place,true,signal,10);
}

export async function searchTopic(query:string,topic:string,signal:AbortSignal) {
  const cards=await zhihuProvider.search(query,'forum',true,signal);
  return cards.map(card=>{
    const courtUse=backgroundUse(card,topic);
    return {...card,courtUse,relevance:courtUse,limitation:fallbackLimitation(card)};
  });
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

export async function investigate(input: InvestigationRequest, provider = demoProvider, signal=modelSignal()) {
  const text = input.argument + " " + input.context;
  const matches = (words: RegExp) => words.test(text);
  const chosen: Place = input.depth !== "quick" ? input.place
    : matches(/失效|反例|必然|局限/) ? "counterexample"
    : matches(/岗位|经历|指导|反馈/) ? "witness"
    : matches(/标准|机会成本|目标/) ? "forum" : "archive";
  const location = locations.find(item => item.id === chosen)!;
  let goal = input.keywords.trim();
  if (modelConfig().mode==='ready' && input.depth !== "deep" && !goal) {
    try {
      const proposed = await modelJson(
        "你是调查助手，根据当前论点、实际发言和地点策略，提出一组简明中文调查关键词。只输出 JSON：{\"query\":\"检索词\"}。",
        { topic:input.topic, argument:input.argument, recent:input.context, strategy:location.strategy },
        modelSignal(signal,5000)
      );
      if (proposed && typeof proposed === "object" && "query" in proposed && typeof proposed.query === "string") {
        goal = proposed.query.trim();
      }
    } catch (error) {
      if (signal.aborted) throw error;
      // 检索词是可选补充，失败后仍可用当前论点和地点策略查找。
    }
  }
  const query = input.depth === "deep" ? input.keywords.trim().slice(0,160) : searchQuery(input.argument, goal, location.strategy);
  const activeProvider = provider === demoProvider && process.env.ZHIHU_ACCESS_SECRET?.trim() ? zhihuProvider : provider;
  const mode = activeProvider === demoProvider ? "demo" : "zhihu";
  const found = await activeProvider.search(query, chosen, input.depth === "deep",signal).catch(error=>{
    if(error instanceof ZhihuSearchError){error.query=query;error.place=chosen;}
    throw error;
  });
  const prepared = await prepareEvidenceCards(found, input.argument,signal);
  if(signal.aborted&&signal.reason?.name!=='TimeoutError') throw new ZhihuSearchError('调查已取消。',499);
  return {mode, place:chosen, query,...prepared};
}
